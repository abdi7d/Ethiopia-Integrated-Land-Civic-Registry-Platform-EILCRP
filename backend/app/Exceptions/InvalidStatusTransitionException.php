<?php

namespace App\Exceptions;

use App\Enums\ApplicationStatus;

class InvalidStatusTransitionException extends \RuntimeException
{
    public function __construct(
        ApplicationStatus $from,
        ApplicationStatus $to,
        int $code = 0,
        ?\Throwable $previous = null
    ) {
        $message = sprintf(
            'Cannot transition application from "%s" to "%s". Allowed transitions from "%s": [%s].',
            $from->value,
            $to->value,
            $from->value,
            implode(', ', array_map(fn (ApplicationStatus $s) => $s->value, $from->allowedTransitions()))
        );

        parent::__construct($message, $code, $previous);
    }
}
