<?php

namespace App\Http\Controllers;

use App\Mail\HomepageEnquiryMail;
use App\Models\SupportMessage;
use App\Models\SupportTicket;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;

class PublicEnquiryController extends Controller
{
    public const RECIPIENT_EMAIL = 'abhaysahany1982@gmail.com';

    /**
     * Store a homepage enquiry and dispatch email notification to abhaysahany1982@gmail.com.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'full_name' => 'required|string|min:2|max:120',
            'mobile' => 'required|string|min:7|max:20',
            'email' => 'required|email|max:150',
            'city' => 'required|string|min:2|max:100',
            'message' => 'required|string|min:10|max:3000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Please check the highlighted enquiry fields.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $fullName = trim((string) $request->input('full_name'));
        $mobile = trim((string) $request->input('mobile'));
        $email = trim((string) $request->input('email'));
        $city = trim((string) $request->input('city'));
        $message = trim((string) $request->input('message'));
        $ticketCode = 'ENQ-' . random_int(1000, 9999);
        $submittedAt = Carbon::now('Asia/Kolkata')->format('d M Y, h:i A');

        $ticket = null;
        try {
            $ticket = SupportTicket::create([
                'ticket_code' => $ticketCode,
                'user_name' => $fullName,
                'user_email' => $email,
                'subject' => "Homepage Enquiry - {$city} ({$mobile})",
                'category' => 'Homepage Enquiry',
                'status' => 'Open',
            ]);

            SupportMessage::create([
                'ticket_id' => $ticket->id,
                'sender_type' => 'user',
                'sender_name' => $fullName,
                'message' => "Mobile: {$mobile}\nCity: {$city}\n\nEnquiry:\n{$message}",
            ]);
        } catch (\Throwable $dbEx) {
            Log::warning("Failed to persist homepage enquiry ticket [{$ticketCode}]: " . $dbEx->getMessage());
        }

        $recipient = config('mail.enquiry_recipient', self::RECIPIENT_EMAIL) ?: self::RECIPIENT_EMAIL;
        $emailSent = false;
        $emailError = null;

        try {
            Mail::to($recipient)->send(new HomepageEnquiryMail(
                $fullName,
                $mobile,
                $email,
                $city,
                $message,
                $ticketCode,
                $submittedAt
            ));
            $emailSent = true;
        } catch (\Throwable $mailEx) {
            $emailError = $mailEx->getMessage();
            Log::error("Homepage enquiry email dispatch failed [{$ticketCode}] to [{$recipient}]: " . $emailError);
        }

        if (!$ticket && !$emailSent) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unable to submit your enquiry right now. Please call +91 9897282660 directly.',
            ], 500);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Thank you! Your enquiry has been submitted successfully.',
            'ticket_code' => $ticketCode,
            'email_sent' => $emailSent,
            'recipient' => $recipient,
            'ticket' => $ticket ? $ticket->load('messages') : null,
        ], 201);
    }
}
