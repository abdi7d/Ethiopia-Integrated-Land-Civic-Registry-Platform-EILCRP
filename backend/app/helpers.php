<?php

/**
 * Project-level helper functions.
 * Auto-loaded via composer.json autoload.files.
 */

/**
 * Returns auth()->id() ONLY when the authenticated actor is a real \App\Models\User.
 *
 * The Property model also extends Authenticatable for the property portal.
 * In portal context, auth()->user() is a Property — its id must NOT be stored
 * in any column that has a foreign key pointing to users.id.
 *
 * Use this helper everywhere you store a "who did this" user reference:
 *   requested_by, reviewed_by, approved_by, changed_by, registered_by, etc.
 *
 * Returns null in portal context or when unauthenticated.
 */
function auth_user_id(): ?int
{
    if (auth()->check() && auth()->user() instanceof \App\Models\User) {
        return auth()->id();
    }
    return null;
}
