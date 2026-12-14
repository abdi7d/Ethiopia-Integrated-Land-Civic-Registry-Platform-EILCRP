<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

/*
|--------------------------------------------------------------------------
| OGC API Features (Root /ogc namespace)
|--------------------------------------------------------------------------
| Discovery endpoints (landing, conformance, collections list) are public
| per OGC API Features spec — clients must be able to discover the service
| without authentication.
|
| Data endpoints (showCollection, items) require the ogc:read scope because
| they expose actual published geometry/boundary data.
|--------------------------------------------------------------------------
*/
Route::prefix('ogc')->group(function () {
    // Public discovery endpoints — no auth required (OGC spec §7.2, §7.4, §7.13)
    Route::get('api',         [\App\Http\Controllers\Ogc\OgcApiFeaturesController::class, 'landing'])->name('ogc.landing');
    Route::get('conformance', [\App\Http\Controllers\Ogc\OgcApiFeaturesController::class, 'conformance'])->name('ogc.conformance');
    Route::get('collections', [\App\Http\Controllers\Ogc\OgcApiFeaturesController::class, 'collections'])->name('ogc.collections');

    // Data endpoints — require ogc:read scope (geometry / boundary data)
    Route::middleware('registry.scope:ogc:read')->group(function () {
        Route::get('collections/{collectionId}',       [\App\Http\Controllers\Ogc\OgcApiFeaturesController::class, 'showCollection'])->name('ogc.collections.show');
        Route::get('collections/{collectionId}/items', [\App\Http\Controllers\Ogc\OgcApiFeaturesController::class, 'items'])->name('ogc.collections.items');
    });
});

