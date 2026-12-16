<?php

namespace App\Services\Llm;

use Closure;
use Psr\Http\Message\StreamInterface;
use RuntimeException;

/**
 * A response body that hands each chunk to a callback the moment curl
 * receives it, so a streamed answer can be shown while it is still being
 * written. (Guzzle's own "stream" option switches to PHP's stream wrapper
 * instead of curl, which is slower to connect and fails behind some proxies.)
 *
 * It also keeps the whole body, so error responses can still be read.
 */
final class CallbackSink implements StreamInterface
{
    private string $buffer = '';

    private int $position = 0;

    /**
     * @param  Closure(string): void  $onChunk
     */
    public function __construct(private readonly Closure $onChunk) {}

    public function received(): bool
    {
        return $this->buffer !== '';
    }

    public function write(string $string): int
    {
        $this->buffer .= $string;
        ($this->onChunk)($string);

        return strlen($string);
    }

    public function __toString(): string
    {
        return $this->buffer;
    }

    public function getContents(): string
    {
        $contents = substr($this->buffer, $this->position);
        $this->position = strlen($this->buffer);

        return $contents;
    }

    public function read(int $length): string
    {
        $chunk = substr($this->buffer, $this->position, $length);
        $this->position += strlen($chunk);

        return $chunk;
    }

    public function close(): void {}

    public function detach()
    {
        return null;
    }

    public function getSize(): ?int
    {
        return strlen($this->buffer);
    }

    public function tell(): int
    {
        return $this->position;
    }

    public function eof(): bool
    {
        return $this->position >= strlen($this->buffer);
    }

    public function isSeekable(): bool
    {
        return true;
    }

    public function seek(int $offset, int $whence = SEEK_SET): void
    {
        $this->position = match ($whence) {
            SEEK_CUR => $this->position + $offset,
            SEEK_END => strlen($this->buffer) + $offset,
            default => $offset,
        };

        if ($this->position < 0) {
            throw new RuntimeException('Cannot seek before the start of the stream.');
        }
    }

    public function rewind(): void
    {
        $this->position = 0;
    }

    public function isWritable(): bool
    {
        return true;
    }

    public function isReadable(): bool
    {
        return true;
    }

    public function getMetadata(?string $key = null)
    {
        return $key === null ? [] : null;
    }
}
