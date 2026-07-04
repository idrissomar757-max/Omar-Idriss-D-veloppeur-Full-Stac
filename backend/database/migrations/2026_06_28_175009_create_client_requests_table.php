<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('client_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('title');
            $table->text('description');
            $table->enum('status', ['PENDING', 'IN_PROGRESS', 'DELIVERED', 'CANCELLED'])->default('PENDING');
            $table->json('files')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('client_requests'); }
};