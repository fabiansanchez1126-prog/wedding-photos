import { useState, useRef, useEffect, useCallback } from "react";

// ── QR Code generator (pure JS, no lib needed) ──────────────────────────────
// We use a public API for simplicity
function QRCode({ url, size = 200 }) {
  const encoded = encodeURIComponent(url);
  return (
    <img
      src={`https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}&bgcolor=1a0a2e&color=f0c060&margin=10`}
      alt="QR Code"
      style={{ width: size, height: size, borderRadius: 12 }}
    />
  );
}

// ── Tiny unique ID ───────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 10);

// ── Main App ─────────────────────────────────────────────────────────────────
export default function WeddingApp() {
  const [view, setView] = useState("gallery"); // gallery | camera | qr | setup
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);
  const [toast, setToast] = useState("");
  const [names, setNames] = useState({ bride: "Sofia", groom: "Andrés", date: "12 · 04 · 2026" });
  const [editNames, setEditNames] = useState({ ...names });
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [facingMode, setFacingMode] = useState("environment");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  // ── Load photos from storage ───────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const result = await window.storage.get("wedding-photos", true);
        if (result?.value) setPhotos(JSON.parse(result.value));
      } catch (_) {}
      try {
        const r2 = await window.storage.get("wedding-names", true);
        if (r2?.value) {
          const saved = JSON.parse(r2.value);
          setNames(saved);
          setEditNames(saved);
        }
      } catch (_) {}
      setLoading(false);
    };
    load();
  }, []);

  // ── Save photos to storage ─────────────────────────────────────────────────
  const savePhotos = async (newPhotos) => {
    try {
      await window.storage.set("wedding-photos", JSON.stringify(newPhotos), true);
    } catch (_) {}
  };

  // ── Camera ─────────────────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setCameraReady(true);
      }
    } catch (e) {
      showToast("No se pudo acceder a la cámara 📷");
    }
  }, [facingMode]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  useEffect(() => {
    if (view === "camera") startCamera();
    else stopCamera();
    return () => { if (view !== "camera") stopCamera(); };
  }, [view, startCamera, stopCamera]);

  const takePhoto = () => {
    if (!videoRef.current || !cameraReady) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const newPhoto = { id: uid(), src: dataUrl, ts: Date.now(), author: "Invitado" };
    const updated = [newPhoto, ...photos];
    setPhotos(updated);
    savePhotos(updated);
    showToast("¡Foto guardada! 💛");
    // flash effect
    document.getElementById("flash")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
  };

  const flipCamera = () => {
    setFacingMode((f) => (f === "environment" ? "user" : "environment"));
  };

  const deletePhoto = async (id) => {
    const updated = photos.filter((p) => p.id !== id);
    setPhotos(updated);
    await savePhotos(updated);
    setLightbox(null);
    showToast("Foto eliminada");
  };

  const downloadPhoto = (photo) => {
    const a = document.createElement("a");
    a.href = photo.src;
    a.download = `boda-${names.bride}-${names.groom}-${photo.id}.jpg`;
    a.click();
  };

  const downloadAll = () => {
    photos.forEach((p, i) => {
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = p.src;
        a.download = `boda-${i + 1}.jpg`;
        a.click();
      }, i * 300);
    });
    showToast(`Descargando ${photos.length} fotos... 📥`);
  };

  const saveNames = async () => {
    setNames(editNames);
    try {
      await window.storage.set("wedding-names", JSON.stringify(editNames), true);
    } catch (_) {}
    showToast("¡Nombres guardados! 💍");
    setView("gallery");
  };

  const appUrl = typeof window !== "undefined" ? window.location.href : "https://tu-boda.app";

  // ── Styles ─────────────────────────────────────────────────────────────────
  const S = {
    app: {
      minHeight: "100vh",
      background: "linear-gradient(160deg, #0d0520 0%, #1a0835 40%, #0a1a3a 100%)",
      color: "#f0e6ff",
      fontFamily: "'Georgia', serif",
      display: "flex",
      flexDirection: "column",
      userSelect: "none",
    },
    header: {
      textAlign: "center",
      padding: "28px 20px 16px",
      borderBottom: "1px solid rgba(240,192,96,0.2)",
      background: "rgba(0,0,0,0.3)",
      backdropFilter: "blur(10px)",
      position: "sticky",
      top: 0,
      zIndex: 10,
    },
    hearts: { color: "#f0c060", fontSize: 14, letterSpacing: 6, marginBottom: 4 },
    title: {
      fontSize: 26,
      fontWeight: "bold",
      background: "linear-gradient(135deg, #f0c060, #fff8e0, #f0c060)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
      margin: "2px 0",
      letterSpacing: 1,
    },
    subtitle: { fontSize: 13, color: "rgba(240,192,96,0.7)", letterSpacing: 3 },
    nav: {
      display: "flex",
      justifyContent: "center",
      gap: 8,
      padding: "12px 16px",
      background: "rgba(0,0,0,0.2)",
    },
    navBtn: (active) => ({
      padding: "8px 16px",
      borderRadius: 30,
      border: active ? "1px solid #f0c060" : "1px solid rgba(240,192,96,0.3)",
      background: active ? "rgba(240,192,96,0.15)" : "transparent",
      color: active ? "#f0c060" : "rgba(240,192,96,0.6)",
      cursor: "pointer",
      fontSize: 13,
      fontFamily: "inherit",
      transition: "all 0.2s",
    }),
    content: { flex: 1, padding: "16px", maxWidth: 600, margin: "0 auto", width: "100%" },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
      gap: 8,
    },
    photoCard: {
      borderRadius: 10,
      overflow: "hidden",
      cursor: "pointer",
      aspectRatio: "4/3",
      background: "rgba(255,255,255,0.05)",
      border: "1px solid rgba(240,192,96,0.15)",
      transition: "transform 0.2s",
    },
    emptyState: {
      textAlign: "center",
      padding: "60px 20px",
      color: "rgba(240,192,96,0.5)",
    },
    camWrap: {
      position: "relative",
      borderRadius: 16,
      overflow: "hidden",
      background: "#000",
      aspectRatio: "4/3",
      maxWidth: 500,
      margin: "0 auto",
    },
    shutterBtn: {
      width: 72,
      height: 72,
      borderRadius: "50%",
      background: "linear-gradient(135deg, #f0c060, #e8a020)",
      border: "4px solid rgba(255,255,255,0.3)",
      cursor: "pointer",
      boxShadow: "0 0 20px rgba(240,192,96,0.5)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 28,
    },
    lightboxOverlay: {
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.92)",
      zIndex: 100,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "column",
      padding: 20,
    },
    toast: {
      position: "fixed",
      bottom: 90,
      left: "50%",
      transform: "translateX(-50%)",
      background: "rgba(240,192,96,0.9)",
      color: "#1a0835",
      padding: "10px 24px",
      borderRadius: 30,
      fontWeight: "bold",
      fontSize: 14,
      zIndex: 200,
      whiteSpace: "nowrap",
      boxShadow: "0 4px 20px rgba(240,192,96,0.4)",
    },
    btn: (variant = "gold") => ({
      padding: "10px 20px",
      borderRadius: 30,
      border: "none",
      cursor: "pointer",
      fontFamily: "inherit",
      fontSize: 14,
      fontWeight: "bold",
      background: variant === "gold"
        ? "linear-gradient(135deg, #f0c060, #e8a020)"
        : "rgba(255,255,255,0.1)",
      color: variant === "gold" ? "#1a0835" : "#f0e6ff",
      transition: "all 0.2s",
    }),
    input: {
      width: "100%",
      padding: "12px 16px",
      borderRadius: 10,
      border: "1px solid rgba(240,192,96,0.3)",
      background: "rgba(255,255,255,0.07)",
      color: "#f0e6ff",
      fontFamily: "inherit",
      fontSize: 16,
      outline: "none",
      boxSizing: "border-box",
    },
    label: { fontSize: 13, color: "rgba(240,192,96,0.7)", marginBottom: 6, display: "block" },
  };

  if (loading) return (
    <div style={{ ...S.app, alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontSize: 40 }}>💍</div>
      <div style={{ color: "rgba(240,192,96,0.7)", marginTop: 12 }}>Cargando recuerdos…</div>
    </div>
  );

  return (
    <div style={S.app}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.hearts}>✦ ♡ ✦</div>
        <div style={S.title}>{names.bride} & {names.groom}</div>
        <div style={S.subtitle}>{names.date}</div>
      </div>

      {/* Nav */}
      <div style={S.nav}>
        {[
          { id: "gallery", label: `📸 Fotos (${photos.length})` },
          { id: "camera", label: "📷 Cámara" },
          { id: "qr", label: "🔲 QR" },
          { id: "setup", label: "⚙️" },
        ].map((n) => (
          <button key={n.id} style={S.navBtn(view === n.id)} onClick={() => setView(n.id)}>
            {n.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={S.content}>

        {/* ── GALLERY ── */}
        {view === "gallery" && (
          <div>
            {photos.length > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <span style={{ color: "rgba(240,192,96,0.6)", fontSize: 13 }}>
                  {photos.length} recuerdo{photos.length !== 1 ? "s" : ""}
                </span>
                <button style={S.btn()} onClick={downloadAll}>⬇ Descargar todas</button>
              </div>
            )}
            {photos.length === 0 ? (
              <div style={S.emptyState}>
                <div style={{ fontSize: 60, marginBottom: 16 }}>📷</div>
                <div style={{ fontSize: 20, marginBottom: 8, color: "rgba(240,192,96,0.8)" }}>
                  ¡Aún no hay fotos!
                </div>
                <div style={{ fontSize: 14 }}>
                  Ve a <strong>Cámara</strong> para tomar la primera foto
                  <br />o comparte el <strong>QR</strong> con los invitados
                </div>
              </div>
            ) : (
              <div style={S.grid}>
                {photos.map((p) => (
                  <div
                    key={p.id}
                    style={S.photoCard}
                    onClick={() => setLightbox(p)}
                  >
                    <img src={p.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── CAMERA ── */}
        {view === "camera" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center" }}>
            <div style={S.camWrap}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
              <div
                id="flash"
                style={{
                  position: "absolute", inset: 0, background: "white",
                  opacity: 0, pointerEvents: "none",
                }}
              />
            </div>
            <canvas ref={canvasRef} style={{ display: "none" }} />
            <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
              <button style={S.btn("ghost")} onClick={flipCamera}>🔄 Voltear</button>
              <button style={S.shutterBtn} onClick={takePhoto}>📸</button>
              <button style={S.btn("ghost")} onClick={() => setView("gallery")}>🖼 Galería</button>
            </div>
            {!cameraReady && (
              <div style={{ color: "rgba(240,192,96,0.6)", fontSize: 13, textAlign: "center" }}>
                Iniciando cámara…<br />
                <span style={{ fontSize: 11 }}>Permite el acceso cuando el navegador lo solicite</span>
              </div>
            )}
          </div>
        )}

        {/* ── QR ── */}
        {view === "qr" && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(240,192,96,0.2)",
              borderRadius: 20,
              padding: 30,
              display: "inline-block",
              maxWidth: 340,
            }}>
              <div style={{ fontSize: 22, marginBottom: 8, color: "#f0c060" }}>📲 Compartir</div>
              <div style={{ fontSize: 13, color: "rgba(240,192,96,0.6)", marginBottom: 20 }}>
                Los invitados escanean este código para abrir la app y subir sus fotos
              </div>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
                <QRCode url={appUrl} size={200} />
              </div>
              <div style={{
                background: "rgba(0,0,0,0.3)",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 11,
                color: "rgba(240,192,96,0.5)",
                wordBreak: "break-all",
                fontFamily: "monospace",
                marginBottom: 16,
              }}>
                {appUrl}
              </div>
              <button
                style={S.btn()}
                onClick={() => {
                  navigator.clipboard?.writeText(appUrl);
                  showToast("¡Link copiado! 🔗");
                }}
              >
                📋 Copiar link
              </button>
              <div style={{ marginTop: 20, fontSize: 12, color: "rgba(240,192,96,0.4)" }}>
                💡 Imprime este QR y colócalo en las mesas del salón
              </div>
            </div>
          </div>
        )}

        {/* ── SETUP ── */}
        {view === "setup" && (
          <div style={{ maxWidth: 400, margin: "0 auto" }}>
            <div style={{ fontSize: 20, color: "#f0c060", marginBottom: 20, textAlign: "center" }}>
              💍 Personalizar boda
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={S.label}>Nombre de la novia</label>
                <input
                  style={S.input}
                  value={editNames.bride}
                  onChange={(e) => setEditNames({ ...editNames, bride: e.target.value })}
                  placeholder="Nombre de la novia"
                />
              </div>
              <div>
                <label style={S.label}>Nombre del novio</label>
                <input
                  style={S.input}
                  value={editNames.groom}
                  onChange={(e) => setEditNames({ ...editNames, groom: e.target.value })}
                  placeholder="Nombre del novio"
                />
              </div>
              <div>
                <label style={S.label}>Fecha de la boda</label>
                <input
                  style={S.input}
                  value={editNames.date}
                  onChange={(e) => setEditNames({ ...editNames, date: e.target.value })}
                  placeholder="12 · 04 · 2026"
                />
              </div>
              <button style={{ ...S.btn(), marginTop: 8, padding: "14px", fontSize: 16 }} onClick={saveNames}>
                💾 Guardar
              </button>
            </div>

            {photos.length > 0 && (
              <div style={{ marginTop: 30, padding: 16, borderTop: "1px solid rgba(240,192,96,0.1)" }}>
                <div style={{ color: "rgba(240,192,96,0.5)", fontSize: 12, marginBottom: 12 }}>
                  Zona de peligro
                </div>
                <button
                  style={{ ...S.btn("ghost"), border: "1px solid rgba(255,80,80,0.4)", color: "rgba(255,150,150,0.8)", width: "100%", padding: 12 }}
                  onClick={() => {
                    if (confirm(`¿Eliminar las ${photos.length} fotos? Esta acción no se puede deshacer.`)) {
                      setPhotos([]);
                      window.storage.set("wedding-photos", "[]", true);
                      showToast("Galería eliminada");
                    }
                  }}
                >
                  🗑 Borrar todas las fotos ({photos.length})
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── LIGHTBOX ── */}
      {lightbox && (
        <div style={S.lightboxOverlay} onClick={() => setLightbox(null)}>
          <img
            src={lightbox.src}
            alt=""
            style={{ maxWidth: "100%", maxHeight: "70vh", borderRadius: 12, objectFit: "contain" }}
            onClick={(e) => e.stopPropagation()}
          />
          <div style={{ display: "flex", gap: 12, marginTop: 20 }} onClick={(e) => e.stopPropagation()}>
            <button style={S.btn()} onClick={() => downloadPhoto(lightbox)}>
              ⬇ Descargar
            </button>
            <button
              style={{ ...S.btn("ghost"), border: "1px solid rgba(255,80,80,0.4)", color: "rgba(255,150,150,0.8)" }}
              onClick={() => deletePhoto(lightbox.id)}
            >
              🗑 Eliminar
            </button>
            <button style={S.btn("ghost")} onClick={() => setLightbox(null)}>
              ✕ Cerrar
            </button>
          </div>
          <div style={{ color: "rgba(240,192,96,0.4)", fontSize: 12, marginTop: 10 }}>
            {new Date(lightbox.ts).toLocaleString("es-CO")}
          </div>
        </div>
      )}

      {/* ── TOAST ── */}
      {toast && <div style={S.toast}>{toast}</div>}

      {/* Footer */}
      <div style={{
        textAlign: "center",
        padding: "12px",
        color: "rgba(240,192,96,0.25)",
        fontSize: 11,
        borderTop: "1px solid rgba(240,192,96,0.08)",
      }}>
        ✦ Con amor para {names.bride} & {names.groom} ✦
      </div>
    </div>
  );
}
