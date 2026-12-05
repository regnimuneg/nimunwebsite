import type { NextApiRequest, NextApiResponse } from 'next'
import { Resend } from 'resend'

// Created on first use: new Resend() throws without a key, which would crash
// the route before the store-closed check can answer.
let resendClient: Resend | null = null
function getResend(): Resend {
  if (!resendClient) resendClient = new Resend(process.env.RESEND_API_KEY)
  return resendClient
}
const ADMIN_EMAIL = 'reg.nimun.eg@gmail.com'
const MERCH_WEBHOOK_URL = process.env.MERCH_WEBHOOK_URL

interface CartItem {
  id: string
  name: string
  type: string
  quantity: number
  image: string
}

interface OrderData {
  firstName: string
  lastName: string
  email: string
  phone: string
  council: string
  paymentMethod: string
  bundle: string | null
  bundlePrice: number
  posterChoice: string | null
  magnetChoice: string | null
  cartItems: CartItem[]
  total: number
  paymentConfirmationUrl: string
  timestamp: string
}

// Generate a unique 6-digit order ID
function generateOrderId(): string {
  const randomNum = Math.floor(100000 + Math.random() * 900000)
  return randomNum.toString()
}

const MAX_FIELD_LENGTH = 200
const MAX_CART_ITEMS = 30
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ALLOWED_PROOF_PREFIXES = ['https://drive.google.com/', 'https://docs.google.com/']

// Escape user input before it goes into email HTML
function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Trimmed string capped at MAX_FIELD_LENGTH ('' for anything that isn't text)
function cleanString(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  return String(value).trim().slice(0, MAX_FIELD_LENGTH)
}

// No line breaks in email headers
function stripLineBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, ' ')
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.MERCH_STORE_OPEN !== 'true') {
    return res.status(403).json({ ok: false, error: 'The merch store is closed.' })
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Partial<OrderData>

    const rawCart = Array.isArray(body.cartItems) ? body.cartItems : []
    if (rawCart.length > MAX_CART_ITEMS) {
      return res.status(400).json({ ok: false, error: 'Too many items in the order' })
    }

    const parsedTimestamp = new Date(String(body.timestamp ?? ''))
    const orderData: OrderData = {
      firstName: cleanString(body.firstName),
      lastName: cleanString(body.lastName),
      email: cleanString(body.email),
      phone: cleanString(body.phone),
      council: cleanString(body.council),
      paymentMethod: cleanString(body.paymentMethod),
      bundle: cleanString(body.bundle) || null,
      bundlePrice: Number(body.bundlePrice) || 0,
      posterChoice: cleanString(body.posterChoice) || null,
      magnetChoice: cleanString(body.magnetChoice) || null,
      cartItems: rawCart
        .filter((item): item is CartItem => !!item && typeof item === 'object')
        .map((item) => ({
          id: cleanString(item.id),
          name: cleanString(item.name),
          type: cleanString(item.type),
          quantity: Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1))),
          image: cleanString(item.image),
        })),
      total: Number(body.total) || 0,
      paymentConfirmationUrl: typeof body.paymentConfirmationUrl === 'string' ? body.paymentConfirmationUrl.trim() : '',
      timestamp: Number.isNaN(parsedTimestamp.getTime()) ? new Date().toISOString() : parsedTimestamp.toISOString(),
    }

    if (
      !orderData.firstName ||
      !orderData.lastName ||
      !orderData.email ||
      !orderData.phone ||
      !orderData.council ||
      orderData.cartItems.length === 0 ||
      !orderData.paymentConfirmationUrl
    ) {
      return res.status(400).json({ ok: false, error: 'Missing required fields' })
    }

    if (!EMAIL_REGEX.test(orderData.email)) {
      return res.status(400).json({ ok: false, error: 'Invalid email address' })
    }

    if (
      orderData.paymentConfirmationUrl.length > 500 ||
      !ALLOWED_PROOF_PREFIXES.some((prefix) => orderData.paymentConfirmationUrl.startsWith(prefix))
    ) {
      return res.status(400).json({ ok: false, error: 'Invalid payment confirmation link' })
    }

    // HTML-safe copies for the email bodies
    const safe = {
      firstName: escapeHtml(orderData.firstName),
      lastName: escapeHtml(orderData.lastName),
      email: escapeHtml(orderData.email),
      phone: escapeHtml(orderData.phone),
      council: escapeHtml(orderData.council),
      bundle: escapeHtml(orderData.bundle),
      total: escapeHtml(orderData.total),
      paymentConfirmationUrl: escapeHtml(orderData.paymentConfirmationUrl),
    }

    // Generate unique order ID
    const orderId = generateOrderId()

    // Build order details
    // Plain items list (sheet) and an escaped copy (emails)
    const itemsList = orderData.cartItems.map(item =>
      `${item.name}${item.quantity > 1 ? ` (x${item.quantity})` : ''}`
    ).join(', ')
    const itemsListHtml = escapeHtml(itemsList)

    // Send confirmation email to delegate
    const delegateEmail = await getResend().emails.send({
      from: 'NIMUN Merch <merch@nimuneg.org>',
      to: orderData.email,
      // replyTo: ADMIN_EMAIL,
      subject: `Order Confirmation #${orderId} - NIMUN Merch`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff !important; color: #000000 !important; padding: 20px;">
          <h1 style="color: #0037c0; border-bottom: 3px solid #0037c0; padding-bottom: 10px;">
            Order Confirmation
          </h1>
          
          <p style="background: #f0f4ff; padding: 12px 16px; border-radius: 8px; font-size: 14px; color: #0037c0;">
            <strong>Order ID:</strong> ${orderId}
          </p>
          
          <p>Dear <strong>${safe.firstName}</strong>,</p>
          
          <p>Thank you for your order! We've received your payment confirmation.</p>
          
          <h2 style="color: #0037c0; margin-top: 24px;">Order Details</h2>
          
          <div style="background: #f7f9ff; padding: 16px; border-radius: 8px; margin: 16px 0;">
            ${orderData.bundle ? `<p style="margin: 0 0 8px;"><strong>Bundle:</strong> ${safe.bundle}</p>` : ''}
            <p style="margin: 0 0 8px;"><strong>Items:</strong> ${itemsListHtml}</p>
            <hr style="border: none; border-top: 2px solid #0037c0; margin: 16px 0;">
            <p style="font-size: 18px; font-weight: bold; margin: 0;">
              Total: ${safe.total} EGP
            </p>
          </div>
          
          <h3 style="color: #0037c0;">Your Information</h3>
          <ul style="line-height: 1.8;">
            <li><strong>Email:</strong> ${safe.email}</li>
            <li><strong>Phone:</strong> ${safe.phone}</li>
            <li><strong>Council:</strong> ${safe.council}</li>
          </ul>
          
          <p style="margin-top: 24px;">
            We'll verify your payment and get in touch soon.
          </p>
          
          <p style="margin-top: 32px; color: #666;">
            Best regards,<br>
            <strong style="color: #0037c0;">NIMUN'26 Team</strong>
          </p>
        </div>
      `,
    })

    // Send notification email to admin
    const adminEmail = await getResend().emails.send({
      from: 'NIMUN Merch <merch@nimuneg.org>',
      to: ADMIN_EMAIL,
      replyTo: orderData.email,
      subject: stripLineBreaks(`New Merch Order #${orderId} - ${orderData.firstName} ${orderData.lastName} (${orderData.total} EGP)`),
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff !important; color: #000000 !important; padding: 20px;">
          <h1 style="color: #0037c0; border-bottom: 3px solid #0037c0; padding-bottom: 10px;">
            New Merch Order Received
          </h1>
          
          <p style="background: #f0f4ff; padding: 12px 16px; border-radius: 8px; font-size: 16px; color: #0037c0; font-weight: bold;">
            Order ID: ${orderId}
          </p>
          
          <h2 style="color: #0037c0; margin-top: 24px;">Customer Information</h2>
          <ul style="line-height: 1.8;">
            <li><strong>Name:</strong> ${safe.firstName} ${safe.lastName}</li>
            <li><strong>Email:</strong> <a href="mailto:${safe.email}">${safe.email}</a></li>
            <li><strong>Phone:</strong> <a href="tel:${safe.phone}">${safe.phone}</a></li>
            <li><strong>Council:</strong> ${safe.council}</li>
          </ul>
          
          <h2 style="color: #0037c0; margin-top: 24px;">Order Details</h2>
          
          <div style="background: #f7f9ff; padding: 16px; border-radius: 8px; margin: 16px 0;">
            ${orderData.bundle ? `<p style="margin: 0 0 8px;"><strong>Bundle:</strong> ${safe.bundle}</p>` : '<p style="margin: 0 0 8px;"><strong>Order Type:</strong> Custom Order</p>'}
            <p style="margin: 0 0 8px;"><strong>Items:</strong> ${itemsListHtml}</p>
            <hr style="border: none; border-top: 2px solid #0037c0; margin: 16px 0;">
            <p style="font-size: 18px; font-weight: bold; margin: 0;">
              Total: ${safe.total} EGP
            </p>
          </div>
          
          <h2 style="color: #0037c0; margin-top: 24px;">Payment Confirmation</h2>
          <p>
            <a href="${safe.paymentConfirmationUrl}" target="_blank" 
               style="display: inline-block; background: #0037c0; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 6px; font-weight: bold;">
              View Payment Confirmation
            </a>
          </p>
          
          <p style="margin-top: 24px; padding: 12px; background: #fef3c7; border-left: 4px solid #fbbf24; border-radius: 4px;">
            <strong>Action Required:</strong> Verify the payment and contact the custome.
          </p>
          
          <hr style="margin: 32px 0; border: none; border-top: 1px solid #ddd;">
          
          <p style="font-size: 12px; color: #999;">
            Order submitted at: ${new Date(orderData.timestamp).toLocaleString('en-US', {
        timeZone: 'Africa/Cairo',
        dateStyle: 'full',
        timeStyle: 'long',
      })}
          </p>
        </div>
      `,
    })

    // Log to Google Sheets via webhook
    if (MERCH_WEBHOOK_URL) {
      try {
        await fetch(MERCH_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'merch_order',
            timestamp: orderData.timestamp,
            orderId: orderId,
            firstName: orderData.firstName,
            lastName: orderData.lastName,
            email: orderData.email,
            phone: orderData.phone,
            council: orderData.council,
            bundle: orderData.bundle || 'Custom Order',
            items: itemsList, // Full list of items
            posterChoice: orderData.posterChoice || '',
            magnetChoice: orderData.magnetChoice || '',
            total: orderData.total,
            paymentMethod: orderData.paymentMethod,
            paymentConfirmationUrl: orderData.paymentConfirmationUrl,
          }),
        })
      } catch (webhookError) {
        console.error('Webhook error:', webhookError)
      }
    } else {
      console.warn('MERCH_WEBHOOK_URL not configured')
    }

    return res.status(200).json({
      ok: true,
      message: 'Order submitted successfully',
      orderId: orderId,
      delegateEmailId: delegateEmail.data?.id,
      adminEmailId: adminEmail.data?.id,
    })
  } catch (error) {
    console.error('Order submission error:', error)
    return res.status(500).json({
      ok: false,
      error: 'Failed to submit order. Please try again.',
    })
  }
}
