<?php

namespace App\Exceptions;

use Exception;

class ChangeFeedCursorException extends Exception
{
    public function __construct(
        string $message,
        protected string $errorCode = 'invalid_cursor',
        protected int $statusCode = 400
    ) {
        parent::__construct($message, $statusCode);
    }

    public function getErrorCode(): string
    {
        return $this->errorCode;
    }

    public function getStatusCode(): int
    {
        return $this->statusCode;
    }
}
