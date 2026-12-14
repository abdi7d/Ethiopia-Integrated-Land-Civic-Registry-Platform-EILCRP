<?php

namespace App\Providers;

use App\Events\ApplicationStatusChanged;
use App\Events\ApplicationSubmitted;
use App\Events\DocumentReuploadRequested;
use App\Events\DocumentReviewed;
use App\Listeners\CreateDocumentReviewNotification;
use App\Listeners\CreateReuploadNotification;
use App\Listeners\CreateStatusChangeNotification;
use App\Listeners\CreateSubmissionNotification;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\DigitalIdentity;
use App\Models\Document;
use App\Models\Jurisdiction;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\PropertyTypeField;
use App\Policies\ApplicationPolicy;
use App\Policies\PersonPolicy;
use App\Policies\PropertyPolicy;
use App\Policies\ResidencyPolicy;
use App\Policies\DigitalIdentityPolicy;
use App\Models\ResidencyRecord;
use App\Models\Service;
use App\Models\Road;
use App\Models\ServiceCategory;
use App\Models\ServiceStep;
use App\Observers\ApplicationObserver;
use App\Observers\DigitalIdentityObserver;
use App\Observers\DocumentObserver;
use App\Observers\JurisdictionObserver;
use App\Observers\PropertyObserver;
use App\Observers\PropertyTypeFieldObserver;
use App\Observers\PropertyTypeObserver;
use App\Observers\RoadObserver;
use App\Observers\ServiceCategoryObserver;
use App\Observers\ServiceObserver;
use App\Observers\ServiceStepObserver;
use App\Observers\PropertyUnitObserver;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // ── Policies ──────────────────────────────────────────────────────────
        Gate::policy(Application::class, ApplicationPolicy::class);
        Gate::policy(\App\Models\ApplicationDocument::class, ApplicationPolicy::class);
        Gate::policy(\App\Models\Person::class, PersonPolicy::class);
        Gate::policy(ResidencyRecord::class, ResidencyPolicy::class);
        Gate::policy(Property::class, PropertyPolicy::class);
        Gate::policy(DigitalIdentity::class, DigitalIdentityPolicy::class);

        // ── Observers ─────────────────────────────────────────────────────────
        ServiceCategory::observe(ServiceCategoryObserver::class);
        Service::observe(ServiceObserver::class);
        ServiceStep::observe(ServiceStepObserver::class);
        Document::observe(DocumentObserver::class);
        Application::observe(ApplicationObserver::class);
        Jurisdiction::observe(JurisdictionObserver::class);
        Road::observe(RoadObserver::class);
        Property::observe(PropertyObserver::class);
        PropertyType::observe(PropertyTypeObserver::class);
        PropertyTypeField::observe(PropertyTypeFieldObserver::class);
        DigitalIdentity::observe(DigitalIdentityObserver::class);

        // ── Event → Listener bindings ─────────────────────────────────────────
        Event::listen(ApplicationSubmitted::class, CreateSubmissionNotification::class);
        Event::listen(ApplicationStatusChanged::class, CreateStatusChangeNotification::class);
        Event::listen(DocumentReviewed::class, CreateDocumentReviewNotification::class);
        Event::listen(DocumentReuploadRequested::class, CreateReuploadNotification::class);

        // ── Registry API Rate Limiters ─────────────────────────────────────────
        // resolve-line is expensive (multi-boundary spatial intersection).
        // Limit to 30 requests per minute, keyed by authenticated token ID
        // so IP-sharing across clients does not bleed quota between them.
        RateLimiter::for('registry-resolve-line', function (Request $request) {
            $user = $request->user('sanctum') ?? $request->user();

            if ($user && method_exists($user, 'currentAccessToken') && $user->currentAccessToken()) {
                // Key by token ID for per-client isolation
                $key = 'registry-resolve-line|token:' . $user->currentAccessToken()->id;
            } elseif ($user) {
                // Fallback: keyed by user ID (session-authenticated admin calls)
                $key = 'registry-resolve-line|user:' . $user->id;
            } else {
                // Unauthenticated requests are blocked by scope middleware before reaching here;
                // still provide a safe IP-based fallback.
                $key = 'registry-resolve-line|ip:' . $request->ip();
            }

            return Limit::perMinute(30)->by($key)->response(function (Request $request, array $headers) {
                return response()->json([
                    'error'   => 'rate_limit_exceeded',
                    'message' => 'Rate limit exceeded for resolve-line. Maximum 30 requests per minute per API client.',
                ], 429, $headers);
            });
        });
    }
}
