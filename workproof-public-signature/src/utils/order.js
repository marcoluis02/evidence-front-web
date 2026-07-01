export function getOrderIdFromPath() {
  const signatureMatch = window.location.pathname.match(/\/public\/orders\/([^/]+)\/signature/i);
  if (signatureMatch?.[1]) return signatureMatch[1];

  const fallbackMatch = window.location.pathname.match(/\/orders\/([^/]+)/i);
  return fallbackMatch?.[1] || "";
}

export function getTokenFromUrl() {
  return new URLSearchParams(window.location.search).get("token") || "";
}

export function formatDate(value) {
  if (!value) return "Sin fecha";
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatSimpleDate(value) {
  if (!value) return "Sin fecha";
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function normalizeStatus(status = "") {
  const map = {
    completed: "Completada",
    in_progress: "En proceso",
    pending: "Pendiente",
    cancelled: "Cancelada",
  };
  return map[status] || status || "Sin estado";
}

export function normalizePriority(priority = "") {
  const map = { alta: "Alta", high: "Alta", media: "Media", medium: "Media", baja: "Baja", low: "Baja" };
  return map[String(priority).toLowerCase()] || priority || "Sin prioridad";
}

export function groupEvidence(evidence = []) {
  return evidence.reduce(
    (acc, item) => {
      const key = item.evidence_type === "signature" ? "signature" : item.stage || "other";
      acc[key] = [...(acc[key] || []), item];
      return acc;
    },
    { before: [], after: [], signature: [], other: [] }
  );
}
