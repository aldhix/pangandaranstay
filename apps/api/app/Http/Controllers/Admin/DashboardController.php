<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Accommodation;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $jumlah = Accommodation::query()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        $counts = collect(Accommodation::STATUS_LABELS)->map(fn (string $label, string $status) => [
            'status' => $status,
            'label' => $label,
            'total' => (int) ($jumlah[$status] ?? 0),
        ])->values();

        $recent = Accommodation::query()
            ->where('status', Accommodation::STATUS_PENDING)
            ->with('location:id,name')
            ->latest()->latest('id')->limit(5)
            ->get(['id', 'name', 'location_id', 'created_at'])
            ->map(fn (Accommodation $a) => [
                'id' => $a->id,
                'name' => $a->name,
                'location' => $a->location?->name,
                'submitted_at' => $a->created_at->toIso8601ZuluString(),
            ]);

        return response()->json(['data' => ['counts' => $counts, 'recent' => $recent]]);
    }
}
