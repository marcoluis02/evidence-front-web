const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://143.198.138.35:8006").replace(/\/$/, "");

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok) {
    const message = typeof body === "string" ? body : body?.detail || body?.message || "No se pudo completar la solicitud.";
    throw new Error(message);
  }

  return body;
}

export async function getPublicOrder({ orderId, token, signal }) {
  const url = new URL(`${API_BASE_URL}/orders/${orderId}/public`);
  url.searchParams.set("token", token);

  const response = await fetch(url, { method: "GET", signal });
  return parseResponse(response);
}

export async function submitPublicSignature({ orderId, token, signatureBlob, signatureText, comments }) {
  const payload = {
    signature_text: signatureText,
    metadata: {
      accepted: true,
      comments,
      signed_from: "public_link",
    },
  };

  const formData = new FormData();
  formData.append("payload", JSON.stringify(payload));
  formData.append("files", signatureBlob, `firma-${orderId}.png`);

  const url = new URL(`${API_BASE_URL}/orders/${orderId}/public-signature`);
  url.searchParams.set("token", token);

  const response = await fetch(url, {
    method: "POST",
    body: formData,
  });

  return parseResponse(response);
}
