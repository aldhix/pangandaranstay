<?php

namespace App\Models;

use Database\Factories\RoomTypeFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RoomType extends Model
{
    /** @use HasFactory<RoomTypeFactory> */
    use HasFactory;

    /** Ubah tipe kamar ikut menaikkan updated_at penginapan (urutan "Terbaru"). */
    protected $touches = ['accommodation'];

    protected $fillable = [
        'accommodation_id', 'name', 'capacity', 'price_weekday', 'price_weekend',
        'price_holiday', 'facilities', 'images',
    ];

    protected function casts(): array
    {
        return [
            'capacity' => 'integer',
            'price_weekday' => 'integer',
            'price_weekend' => 'integer',
            'price_holiday' => 'integer',
            'facilities' => 'array',
            'images' => 'array',
        ];
    }

    public function accommodation(): BelongsTo
    {
        return $this->belongsTo(Accommodation::class);
    }
}
