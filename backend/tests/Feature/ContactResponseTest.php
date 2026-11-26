<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ContactResponseTest extends TestCase
{
    use RefreshDatabase;

    public function test_created_contact_includes_the_persisted_default_values(): void
    {
        $this->postJson('/api/messages', [
            'name' => 'Portfolio visitor',
            'email' => 'visitor@example.test',
            'subject' => 'Project enquiry',
            'message' => 'I would like to discuss a new web project.',
        ])->assertCreated()
            ->assertJsonPath('is_read', false)
            ->assertJsonPath('source', 'CONTACT');
    }
}
