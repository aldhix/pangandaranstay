<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveReferenceRequest;
use App\Models\Category;
use App\Models\Location;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

/** F10: kategori dan kawasan (`{type}` = categories | locations). */
class ReferenceController extends Controller
{
    public const NAMA_DIPAKAI = 'Nama sudah dipakai.';

    private const MODELS = ['categories' => Category::class, 'locations' => Location::class];

    public function index(Request $request, string $type): JsonResponse
    {
        $search = trim((string) ($request->validate(['search' => ['nullable', 'string', 'max:100']])['search'] ?? ''));
        $rows = self::query($type)
            ->withCount('accommodations')
            ->when($search !== '', fn ($q) => $q->where('name', 'like', '%'.addcslashes($search, '\\%_').'%'))
            ->orderBy('name')->orderBy('id')
            ->get(['id', 'name']);

        return response()->json(['data' => $rows->map(fn (Model $m) => self::row($m))->all()]);
    }

    public function store(SaveReferenceRequest $request, string $type): JsonResponse
    {
        $model = self::save($type, self::query($type)->newModelInstance(), $request->validated('name'));

        return response()->json(['data' => self::row($model->loadCount('accommodations'))], 201);
    }

    public function update(SaveReferenceRequest $request, string $type, int $id): JsonResponse
    {
        $model = self::save($type, self::find($type, $id), $request->validated('name'));

        return response()->json(['data' => self::row($model->loadCount('accommodations'))]);
    }

    public function destroy(string $type, int $id): Response|JsonResponse
    {
        $model = self::find($type, $id);
        $count = $model->accommodations()->count();
        if ($count > 0) {
            return self::dipakai($count);
        }
        try {
            $model->delete();
        } catch (QueryException $e) {
            // Penginapan baru dibuat bersamaan (foreign key menolak); galat lain dilempar lagi.
            $count = $model->accommodations()->count();
            if ($count === 0) {
                throw $e;
            }

            return self::dipakai($count);
        }

        return response()->noContent();
    }

    public static function find(string $type, int $id): Model
    {
        $model = self::query($type)->find($id);
        if (! $model) {
            throw new HttpResponseException(response()->json(['message' => 'Data tidak ditemukan.'], 404));
        }

        return $model;
    }

    public static function nameTaken(string $type, string $name, ?int $ignoreId): bool
    {
        return self::query($type)
            ->whereRaw('LOWER(name) = ?', [mb_strtolower(trim($name))])
            ->when($ignoreId !== null, fn ($q) => $q->whereKeyNot($ignoreId))
            ->exists();
    }

    private static function query(string $type): \Illuminate\Database\Eloquent\Builder
    {
        return (self::MODELS[$type])::query();
    }

    private static function save(string $type, Model $model, string $name): Model
    {
        $model->name = $name;
        try {
            $model->save();
        } catch (UniqueConstraintViolationException) {
            // Nama sama dikirim bersamaan dari tab lain.
            throw ValidationException::withMessages(['name' => self::NAMA_DIPAKAI]);
        }

        return $model;
    }

    private static function row(Model $m): array
    {
        return ['id' => $m->id, 'name' => $m->name, 'accommodations_count' => (int) $m->accommodations_count];
    }

    private static function dipakai(int $count): JsonResponse
    {
        return response()->json(['message' => "Masih dipakai $count penginapan."], 409);
    }
}
