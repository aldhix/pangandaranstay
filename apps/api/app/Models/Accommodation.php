<?php

namespace App\Models;

use App\Observers\AccommodationObserver;
use Database\Factories\AccommodationFactory;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[ObservedBy(AccommodationObserver::class)]
class Accommodation extends Model
{
    /** @use HasFactory<AccommodationFactory> */
    use HasFactory;

    public const STATUS_DRAFT = 'draft';

    public const STATUS_PENDING = 'pending';

    public const STATUS_PUBLISHED = 'published';

    public const STATUS_REJECTED = 'rejected';

    /** Urutan tetap + label tampilan (satu sumber: dashboard & admin). */
    public const STATUS_LABELS = [
        self::STATUS_PENDING => 'Menunggu tinjauan',
        self::STATUS_PUBLISHED => 'Terbit',
        self::STATUS_DRAFT => 'Draft',
        self::STATUS_REJECTED => 'Ditolak',
    ];

    /** Field internal admin: jangan pernah keluar lewat toArray()/JSON. */
    protected $hidden = ['contact_name', 'whatsapp_number', 'rejection_reason'];

    protected $fillable = [
        'category_id', 'location_id', 'name', 'slug', 'description', 'address', 'maps_url',
        'facilities', 'images', 'contact_name', 'whatsapp_number', 'status',
        'rejection_reason', 'published_at',
    ];

    protected function casts(): array
    {
        return [
            'facilities' => 'array',
            'images' => 'array',
            'published_at' => 'datetime',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    public function roomTypes(): HasMany
    {
        return $this->hasMany(RoomType::class);
    }
}
