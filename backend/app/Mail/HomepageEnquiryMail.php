<?php

namespace App\Mail;

use App\Services\EmailTemplateRenderer;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class HomepageEnquiryMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $fullName;
    public string $mobile;
    public string $visitorEmail;
    public string $city;
    public string $enquiryMessage;
    public string $ticketCode;
    public string $submittedAt;

    public function __construct(
        string $fullName,
        string $mobile,
        string $visitorEmail,
        string $city,
        string $enquiryMessage,
        string $ticketCode,
        string $submittedAt
    ) {
        $this->fullName = $fullName;
        $this->mobile = $mobile;
        $this->visitorEmail = $visitorEmail;
        $this->city = $city;
        $this->enquiryMessage = $enquiryMessage;
        $this->ticketCode = $ticketCode;
        $this->submittedAt = $submittedAt;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "[Vyapar AdNET Enquiry #{$this->ticketCode}] {$this->fullName} ({$this->city})",
            replyTo: [
                new Address($this->visitorEmail, $this->fullName),
            ],
        );
    }

    public function content(): Content
    {
        $eName = htmlspecialchars($this->fullName, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $eMobile = htmlspecialchars($this->mobile, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $eEmail = htmlspecialchars($this->visitorEmail, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $eCity = htmlspecialchars($this->city, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $eMessage = nl2br(htmlspecialchars($this->enquiryMessage, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
        $eCode = htmlspecialchars($this->ticketCode, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $eTime = htmlspecialchars($this->submittedAt, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        $logoSrc = EmailTemplateRenderer::shouldEmbedLogo()
            ? 'cid:logo-email.png'
            : config('mail.logo_url', 'https://vyaparadnet.com/images/logo-email.png');

        $html = <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>New Vyapar AdNET Website Enquiry</title>
</head>
<body style="margin:0;padding:24px;background-color:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#1E293B;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="background:#FFFFFF;padding:20px 28px;border-bottom:1px solid #E2E8F0;text-align:left;">
        <img src="{$logoSrc}" alt="Vyapar AdNET" style="height:44px;width:auto;display:block;" />
      </td>
    </tr>
    <tr>
      <td style="background:linear-gradient(135deg,#0F4C81 0%,#082d4d 100%);padding:22px 28px;color:#FFFFFF;">
        <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#fed7aa;margin-bottom:6px;">
          New Homepage Enquiry • #{$eCode}
        </div>
        <h1 style="margin:0;font-size:20px;font-weight:700;color:#FFFFFF;">
          Lead Details From www.vyaparadnet.com
        </h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <table role="presentation" width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:14px;">
          <tr>
            <td style="width:140px;font-weight:700;color:#64748B;border-bottom:1px solid #F1F5F9;">Full Name</td>
            <td style="color:#1E293B;font-weight:700;border-bottom:1px solid #F1F5F9;">{$eName}</td>
          </tr>
          <tr>
            <td style="font-weight:700;color:#64748B;border-bottom:1px solid #F1F5F9;">Mobile Number</td>
            <td style="border-bottom:1px solid #F1F5F9;"><a href="tel:{$eMobile}" style="color:#0F4C81;font-weight:700;text-decoration:none;">{$eMobile}</a></td>
          </tr>
          <tr>
            <td style="font-weight:700;color:#64748B;border-bottom:1px solid #F1F5F9;">Email Address</td>
            <td style="border-bottom:1px solid #F1F5F9;"><a href="mailto:{$eEmail}" style="color:#0F4C81;text-decoration:none;">{$eEmail}</a></td>
          </tr>
          <tr>
            <td style="font-weight:700;color:#64748B;border-bottom:1px solid #F1F5F9;">City</td>
            <td style="color:#1E293B;border-bottom:1px solid #F1F5F9;">{$eCity}</td>
          </tr>
          <tr>
            <td style="font-weight:700;color:#64748B;border-bottom:1px solid #F1F5F9;">Submitted At</td>
            <td style="color:#64748B;border-bottom:1px solid #F1F5F9;">{$eTime} IST</td>
          </tr>
        </table>

        <div style="margin-top:20px;padding:16px;background:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #FF7A00;border-radius:10px;">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#FF7A00;margin-bottom:6px;">
            Enquiry Message
          </div>
          <div style="font-size:14px;line-height:1.65;color:#1E293B;">
            {$eMessage}
          </div>
        </div>
      </td>
    </tr>
    <tr>
      <td style="background:#F8FAFC;padding:14px 28px;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
        Sent from Vyapar AdNET Website Contact Form • Reply directly to respond to {$eName}.
      </td>
    </tr>
  </table>
</body>
</html>
HTML;

        return new Content(
            htmlString: $html,
        );
    }

    public function build()
    {
        if (EmailTemplateRenderer::shouldEmbedLogo()) {
            $this->withSymfonyMessage(function ($message) {
                $logoPath = EmailTemplateRenderer::getLogoPath();
                if (file_exists($logoPath)) {
                    $message->embedFromPath($logoPath, 'logo-email.png', 'image/png');
                }
            });
        }

        return $this;
    }

    public function attachments(): array
    {
        return [];
    }
}
