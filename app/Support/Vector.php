<?php

namespace App\Support;

/**
 * Embedding vectors packed as little-endian 32-bit floats for storage, and
 * compared with a dot product (equal to cosine similarity for unit vectors).
 */
final class Vector
{
    /**
     * @param  list<float>  $values
     */
    public static function pack(array $values): string
    {
        return pack('g*', ...$values);
    }

    /**
     * @return list<float>
     */
    public static function unpack(string $packed): array
    {
        return array_values(unpack('g*', $packed) ?: []);
    }

    /**
     * @param  list<float>  $a
     * @param  list<float>  $b
     */
    public static function dot(array $a, array $b): float
    {
        $sum = 0.0;
        $length = min(count($a), count($b));

        for ($i = 0; $i < $length; $i++) {
            $sum += $a[$i] * $b[$i];
        }

        return $sum;
    }
}
