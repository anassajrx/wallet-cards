import "server-only";
import { createSign } from "node:crypto";
import { adminClient } from "@/lib/supabase/admin";
import { appUrl } from "@/lib/env";
import type { CardView } from "@/lib/types";
import { CARD_VIEW_SELECT } from "@/lib/types";

// Google Wallet loyalty cards (Android). Env:
//   GOOGLE_WALLET_ISSUER_ID              — from Google Pay & Wallet Console
//   GOOGLE_WALLET_SERVICE_ACCOUNT_JSON   — the whole JSON key of a Google Cloud service account
// The service account must be added as a user of the issuer account in the Wallet Console.

type ServiceAccount = { client_email: string; private_key: string };
const API = "https://walletobjects.googleapis.com/walletobjects/v1";

function config(): { issuer: string; sa: ServiceAccount } | null {
  const issuer = process.env.GOOGLE_WALLET_ISSUER_ID?.trim();
  const raw = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON;
  if (!issuer || !raw) return null;
  try {
    const sa = JSON.parse(raw) as ServiceAccount;
    if (!sa.client_email || !sa.private_key) return null;
    return { issuer, sa: { ...sa, private_key: sa.private_key.replace(/\\n/g, "\n") } };
  } catch {
    return null;
  }
}

export function googleWalletConfigured() {
  return config() !== null;
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");

function signJwt(sa: ServiceAccount, payload: Record<string, unknown>) {
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(payload));
  const sig = createSign("RSA-SHA256").update(`${head}.${body}`).sign(sa.private_key);
  return `${head}.${body}.${b64url(sig)}`;
}

const idPart = (uuid: string) => uuid.replace(/-/g, "");
export const classIdFor = (issuer: string, programId: string) => `${issuer}.prog_${idPart(programId)}`;
export const objectIdFor = (issuer: string, cardId: string) => `${issuer}.card_${idPart(cardId)}`;

function buildClass(issuer: string, card: CardView) {
  const p = card.program;
  return {
    id: classIdFor(issuer, p.id),
    issuerName: p.business.name.slice(0, 40),
    programName: p.name.slice(0, 40),
    programLogo: {
      sourceUri: { uri: p.business.logo_url || `${appUrl()}/icon` },
      contentDescription: { defaultValue: { language: "fr", value: p.business.name } },
    },
    hexBackgroundColor: p.card_color,
    reviewStatus: "UNDER_REVIEW",
    multipleDevicesAndHoldersAllowedStatus: "ONE_USER_ALL_DEVICES",
  };
}

function buildObject(issuer: string, card: CardView) {
  const p = card.program;
  const progress = card.balance >= p.goal ? p.goal : card.balance; // full until the reward is given
  const ready = Math.floor(card.balance / p.goal);
  return {
    id: objectIdFor(issuer, card.id),
    classId: classIdFor(issuer, p.id),
    state: "ACTIVE",
    accountId: card.public_token.slice(0, 8).toUpperCase(),
    accountName: card.customer.first_name,
    loyaltyPoints: {
      label: p.kind === "stamps" ? "Tampons" : "Points",
      balance: { string: `${progress} / ${p.goal}` },
    },
    secondaryLoyaltyPoints: { label: "Récompenses prêtes", balance: { int: ready } },
    textModulesData: [{ id: "reward", header: "Récompense", body: `${p.goal} ${p.kind === "stamps" ? "tampons" : "points"} = ${p.reward_text}` }],
    barcode: { type: "QR_CODE", value: `${appUrl()}/staff/card/${card.public_token}`, alternateText: "Montrez ce code en caisse" },
    linksModuleData: { uris: [{ uri: `${appUrl()}/c/${card.public_token}`, description: "Ma carte", id: "card" }] },
  };
}

// "Add to Google Wallet" link. The JWT carries the class and object: Google creates them on save.
export function saveUrl(card: CardView): string | null {
  const c = config();
  if (!c) return null;
  const origin = new URL(appUrl()).origin;
  const jwt = signJwt(c.sa, {
    iss: c.sa.client_email,
    aud: "google",
    typ: "savetowallet",
    origins: [origin],
    payload: { loyaltyClasses: [buildClass(c.issuer, card)], loyaltyObjects: [buildObject(c.issuer, card)] },
  });
  return `https://pay.google.com/gp/v/save/${jwt}`;
}

let cachedToken: { value: string; exp: number } | null = null;
async function accessToken(sa: ServiceAccount) {
  if (cachedToken && cachedToken.exp > Date.now() + 60_000) return cachedToken.value;
  const now = Math.floor(Date.now() / 1000);
  const assertion = signJwt(sa, {
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/wallet_object.issuer",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  });
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  if (!res.ok) throw new Error(`google token ${res.status}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: json.access_token, exp: Date.now() + json.expires_in * 1000 };
  return json.access_token;
}

async function api(method: string, path: string, body?: unknown) {
  const c = config()!;
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await accessToken(c.sa)}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res;
}

async function loadCard(token: string) {
  const { data } = await adminClient().from("cards").select(CARD_VIEW_SELECT).eq("public_token", token).maybeSingle();
  return data as (CardView & { google_object_id: string | null }) | null;
}

// Push the new balance to the Google Wallet card (if the customer saved one).
// `message` also shows a notification on the phone (Google limits these per day).
export async function syncGoogleCard(token: string, message?: { header: string; body: string }) {
  const c = config();
  if (!c) return;
  const card = await loadCard(token);
  if (!card?.google_object_id) return;
  try {
    const obj = buildObject(c.issuer, card);
    const res = await api("PATCH", `/loyaltyObject/${encodeURIComponent(card.google_object_id)}`, {
      loyaltyPoints: obj.loyaltyPoints,
      secondaryLoyaltyPoints: obj.secondaryLoyaltyPoints,
    });
    if (res.status === 404) return; // not saved on a phone (yet)
    if (message) {
      await api("POST", `/loyaltyObject/${encodeURIComponent(card.google_object_id)}/addMessage`, {
        message: { header: message.header.slice(0, 60), body: message.body.slice(0, 200), messageType: "TEXT_AND_NOTIFY" },
      });
      await adminClient().from("notifications").insert({ card_id: card.id, kind: "wallet_message", channel: "google_wallet" });
    }
  } catch (e) {
    console.error("google wallet sync failed", (e as Error).message);
  }
}
