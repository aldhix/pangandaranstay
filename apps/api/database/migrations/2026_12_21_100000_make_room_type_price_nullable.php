<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('room_types', function (Blueprint $table) {
            $table->unsignedSmallInteger('capacity')->nullable()->default(null)->change();
            $table->unsignedInteger('price_weekday')->nullable()->change();
            $table->unsignedInteger('price_weekend')->nullable()->change();
            $table->unsignedInteger('price_holiday')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('room_types', function (Blueprint $table) {
            $table->unsignedSmallInteger('capacity')->default(2)->nullable(false)->change();
            $table->unsignedInteger('price_weekday')->nullable(false)->change();
            $table->unsignedInteger('price_weekend')->nullable(false)->change();
            $table->unsignedInteger('price_holiday')->nullable(false)->change();
        });
    }
};
