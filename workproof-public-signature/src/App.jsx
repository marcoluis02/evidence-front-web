import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Image as ImageIcon,
  Loader2,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import SignaturePad from "./components/SignaturePad.jsx";
import { getPublicOrder, submitPublicSignature } from "./services/ordersApi.js";
import {
  formatDate,
  formatSimpleDate,
  getOrderIdFromPath,
  getTokenFromUrl,
  groupEvidence,
  normalizePriority,
  normalizeStatus,
} from "./utils/order.js";

const SIGNATURE_TEXT =
  "Firma de conformidad del cliente. El servicio fue revisado y aceptado.";
const DEFAULT_COMMENTS =
  "El cliente confirma que el servicio fue realizado correctamente.";

function InfoPill({ icon: Icon, label, value }) {
  return (
    <div className="info-pill">
      <Icon size={18} />
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function EvidenceGallery({ title, items }) {
  if (!items?.length) return null;

  return (
    <section className="evidence-section">
      <div className="section-heading compact">
        <div>
          <span className="eyebrow">Evidencia</span>
          <h2>{title}</h2>
        </div>
        <span className="counter-chip">{items.length}</span>
      </div>

      <div className="evidence-grid">
        {items.map((item) => (
          <a
            className="evidence-card"
            href={item.file_url}
            target="_blank"
            rel="noreferrer"
            key={item.id}
          >
            {item.evidence_type === "photo" && item.file_url ? (
              <img
                src={item.file_url}
                alt={`Evidencia ${item.stage || "servicio"}`}
                loading="lazy"
              />
            ) : (
              <div className="evidence-fallback">
                <ImageIcon size={26} />
              </div>
            )}

            <div className="evidence-caption">
              <strong>
                {item.evidence_type === "signature" ? "Firma" : "Foto"}
              </strong>
              <span>{formatSimpleDate(item.created_at)}</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

function SuccessModal({ order }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="success-modal">
        <div className="success-icon">
          <CheckCircle2 size={42} />
        </div>
        <span className="eyebrow">Firma recibida</span>
        <h2>Gracias, tu conformidad quedó registrada.</h2>
        <p>
          Se envió la firma para la orden{" "}
          <strong>{order?.title || "de servicio"}</strong>. Ya puedes cerrar
          esta ventana.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const orderId = useMemo(() => getOrderIdFromPath(), []);
  const token = useMemo(() => getTokenFromUrl(), []);

  const [order, setOrder] = useState(null);
  const [signatureBlob, setSignatureBlob] = useState(null);
  const [accepted, setAccepted] = useState(false);
  const [comments, setComments] = useState(DEFAULT_COMMENTS);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrder() {
      try {
        setLoading(true);
        setError("");

        if (!orderId || !token) {
          throw new Error("El enlace no incluye order_id o token válido.");
        }

        const data = await getPublicOrder({
          orderId,
          token,
          signal: controller.signal,
        });

        if (!data || !data.id) {
          throw new Error("El servidor no regresó información válida de la orden.");
        }

        setOrder(data);
        setAccepted(Boolean(data?.has_signature_uploaded));
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "No se pudo cargar la orden.");
          setOrder(null);
        }
      } finally {
        setLoading(false);
      }
    }

    loadOrder();

    return () => controller.abort();
  }, [orderId, token]);

  const groupedEvidence = useMemo(
    () => groupEvidence(order?.evidence || []),
    [order]
  );

  const primaryClient =
    order?.clients?.find((client) => client.is_primary) || order?.clients?.[0];

  const isAlreadySigned = Boolean(
    order?.has_signature_uploaded || order?.signature_count > 0
  );

  const canSubmit =
    Boolean(signatureBlob) && accepted && !submitting && !isAlreadySigned;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit) return;

    try {
      setSubmitting(true);
      setError("");

      await submitPublicSignature({
        orderId,
        token,
        signatureBlob,
        signatureText: SIGNATURE_TEXT,
        comments,
      });

      setSuccess(true);
      setOrder((current) =>
        current
          ? {
              ...current,
              has_signature_uploaded: true,
              signature_count: (current.signature_count || 0) + 1,
            }
          : current
      );
    } catch (err) {
      setError(err.message || "No se pudo enviar la firma.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="app-shell center-screen">
        <div className="loading-card">
          <Loader2 className="spin" size={34} />
          <p>Cargando orden segura...</p>
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="app-shell center-screen">
        <div className="error-card">
          <AlertCircle size={34} />
          <h1>No pudimos abrir este enlace</h1>
          <p>
            {error ||
              "No se pudo cargar la orden pública. Revisa que el order_id y el token sean correctos."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="app-shell">
      {success && <SuccessModal order={order} />}

      <section className="hero-card">
        <div className="brand-row">
          <div className="brand-mark">
            <ShieldCheck size={23} />
          </div>
          <span>Workproof</span>
          <small>Enlace seguro</small>
        </div>

        <div className="hero-content">
          <div>
            <span className="eyebrow">
              <Sparkles size={14} /> Revisión del servicio
            </span>
            <h1>{order?.title || "Orden de servicio"}</h1>
            <p>
              {order?.description ||
                "Revisa la información del servicio antes de firmar."}
            </p>
          </div>

          <div className={`status-badge ${isAlreadySigned ? "signed" : "pending"}`}>
            {isAlreadySigned ? (
              <CheckCircle2 size={18} />
            ) : (
              <ClipboardCheck size={18} />
            )}
            {isAlreadySigned ? "Ya firmado" : "Pendiente de firma"}
          </div>
        </div>

        <div className="info-grid">
          <InfoPill
            icon={CalendarClock}
            label="Programado"
            value={formatDate(order?.scheduled_at)}
          />
          <InfoPill
            icon={MapPin}
            label="Ubicación"
            value={order?.service_address || "Sin dirección"}
          />
          <InfoPill
            icon={ClipboardCheck}
            label="Estado"
            value={normalizeStatus(order?.status)}
          />
          <InfoPill
            icon={AlertCircle}
            label="Prioridad"
            value={normalizePriority(order?.priority)}
          />
        </div>
      </section>

      <div className="content-grid">
        <section className="details-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Resumen</span>
              <h2>Datos de la orden</h2>
            </div>
          </div>

          <div className="detail-list">
            <div>
              <span>Cliente</span>
              <strong>{primaryClient?.full_name || "Cliente"}</strong>
            </div>
            <div>
              <span>Correo</span>
              <strong>{primaryClient?.email || "No disponible"}</strong>
            </div>
            <div>
              <span>Teléfono</span>
              <strong>{primaryClient?.phone || "No disponible"}</strong>
            </div>
            <div>
              <span>Evidencias</span>
              <strong>
                {order?.evidence_count || order?.evidence?.length || 0} registros
              </strong>
            </div>
          </div>

          {order?.instructions && (
            <div className="instructions-box">
              <span>Instrucciones</span>
              <p>{order.instructions}</p>
            </div>
          )}
        </section>

        <section className="trust-card">
          <LockKeyhole size={24} />
          <h2>Antes de firmar</h2>
          <p>
            Revisa las evidencias del servicio. Tu firma se guardará junto con
            la confirmación de aceptación.
          </p>
          <div className="mini-checks">
            <span>
              <CheckCircle2 size={15} /> Link validado por token
            </span>
            <span>
              <CheckCircle2 size={15} /> Firma con imagen adjunta
            </span>
            <span>
              <CheckCircle2 size={15} /> Registro de conformidad
            </span>
          </div>
        </section>
      </div>

      <EvidenceGallery title="Antes del servicio" items={groupedEvidence.before} />
      <EvidenceGallery title="Después del servicio" items={groupedEvidence.after} />
      <EvidenceGallery title="Firma registrada" items={groupedEvidence.signature} />

      <form className="sign-form" onSubmit={handleSubmit}>
        <SignaturePad
          disabled={isAlreadySigned}
          onChange={({ blob, isEmpty }) =>
            setSignatureBlob(isEmpty ? null : blob)
          }
        />

        <section className="acceptance-card">
          <label className="comments-label" htmlFor="comments">
            Comentario de conformidad
          </label>

          <textarea
            id="comments"
            value={comments}
            onChange={(event) => setComments(event.target.value)}
            rows={4}
            disabled={isAlreadySigned}
          />

          <label className="acceptance-check">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              disabled={isAlreadySigned}
            />
            <span>Acepto que el servicio fue revisado y realizado correctamente.</span>
          </label>

          {error && (
            <div className="inline-error">
              <AlertCircle size={17} /> {error}
            </div>
          )}

          <button className="submit-button" type="submit" disabled={!canSubmit}>
            {submitting ? (
              <Loader2 className="spin" size={20} />
            ) : (
              <CheckCircle2 size={20} />
            )}
            {isAlreadySigned
              ? "Firma ya registrada"
              : submitting
                ? "Enviando firma..."
                : "Enviar firma"}
          </button>
        </section>
      </form>
    </main>
  );
}