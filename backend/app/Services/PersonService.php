<?php

namespace App\Services;

use App\Models\Person;
use App\Models\StatusHistory;
use App\Models\Event;
use Illuminate\Database\Eloquent\Collection;

class PersonService extends TransactionalService
{
    public function createPerson(array $data): Person
    {
        return $this->executeTransaction(function () use ($data) {
            return Person::create($data);
        });
    }

    public function updatePerson(Person $person, array $data): Person
    {
        return $this->executeTransaction(function () use ($person, $data) {
            $person = Person::lockForUpdate()->find($person->id);
            $oldStatus = $person->status;
            $person->update($data);

            if (isset($data['status']) && $data['status'] !== $oldStatus) {
                StatusHistory::record(
                    Person::class,
                    $person->id,
                    $oldStatus,
                    $data['status'],
                    auth()->id(),
                    $data['reason'] ?? null
                );

                Event::log('UPDATED', Person::class, $person->id, auth()->id());
            }

            return $person;
        });
    }

    public function deactivatePerson(Person $person, string $reason = null): Person
    {
        return $this->updatePerson($person, [
            'status' => 'inactive',
            'reason' => $reason,
        ]);
    }

    public function archivePerson(Person $person, string $reason = null): Person
    {
        return $this->updatePerson($person, [
            'status' => 'archived',
            'reason' => $reason,
        ]);
    }

    public function getPersonWithRelationships(int $personId): ?Person
    {
        return Person::with([
            'digitalIdentities',
            'residencyRecords',
            'propertyOwnerships',
            'households',
            'householdMembers',
        ])->find($personId);
    }

    public function getPersonResidencyHistory(int $personId): Collection
    {
        return Person::find($personId)?->residencyRecords()->orderBy('started_at', 'desc')->get() ?? collect();
    }

    public function getPersonOwnershipHistory(int $personId): Collection
    {
        return Person::find($personId)?->propertyOwnerships()->orderBy('start_date', 'desc')->get() ?? collect();
    }

    public function searchPersons(string $query, int $limit = 20): Collection
    {
        return Person::where('first_name', 'like', "%{$query}%")
            ->orWhere('last_name', 'like', "%{$query}%")
            ->orWhere('national_id', 'like', "%{$query}%")
            ->limit($limit)
            ->get();
    }
}
