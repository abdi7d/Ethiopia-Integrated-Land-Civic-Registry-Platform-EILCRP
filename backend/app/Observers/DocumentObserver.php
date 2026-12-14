<?php

namespace App\Observers;

use App\Models\Document;
use Illuminate\Support\Facades\Cache;

class DocumentObserver
{
    public function saved(Document $document): void
    {
        $this->clearCache();
    }

    public function deleted(Document $document): void
    {
        $this->clearCache();
    }

    protected function clearCache(): void
    {
        Cache::forget('documents_index');
    }
}
