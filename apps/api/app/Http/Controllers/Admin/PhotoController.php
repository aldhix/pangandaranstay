<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\OrderPhotosRequest;
use App\Http\Requests\Admin\UploadPhotoRequest;
use App\Services\PhotoManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** F12: foto penginapan (tanpa roomId) dan foto kamar. Id diambil dari route (nama), bukan urutan argumen. */
class PhotoController extends Controller
{
    public function __construct(private PhotoManager $photos) {}

    public function store(UploadPhotoRequest $request): JsonResponse
    {
        [$id, $roomId] = $this->ids($request);

        return response()->json(['data' => $this->photos->add($id, $roomId, $request->file('photo'))], 201);
    }

    public function order(OrderPhotosRequest $request): JsonResponse
    {
        [$id, $roomId] = $this->ids($request);

        return response()->json(['data' => $this->photos->reorder($id, $roomId, $request->validated('keys'))]);
    }

    public function destroy(Request $request): JsonResponse
    {
        [$id, $roomId] = $this->ids($request);
        PhotoManager::ensureExists($id, $roomId);

        return response()->json(['data' => $this->photos->remove($id, $roomId, (string) $request->route('key'))]);
    }

    /** @return array{0: int, 1: int|null} */
    private function ids(Request $request): array
    {
        $room = $request->route('roomId');

        return [(int) $request->route('id'), $room === null ? null : (int) $room];
    }
}
