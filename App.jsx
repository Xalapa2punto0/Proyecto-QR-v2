import React, { useState, useEffect, useRef } from "react";
import QRCode from "qrcode";
import { Html5Qrcode } from "html5-qrcode";

export default function App() {
  const [text, setText] = useState("");
  const [list, setList] = useState([]);
  const [message, setMessage] = useState("");
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("qrcodes") || "[]");
    setList(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem("qrcodes", JSON.stringify(list));
  }, [list]);

  async function createQr(e) {
    e.preventDefault();
    if (!text) return setMessage("Ingresa un texto");

    const id = Date.now().toString();
    const dataUrl = await QRCode.toDataURL(text, { width: 200 });

    const newItem = {
      id,
      text,
      img: dataUrl,
      scanned: false,
      scanCount: 0,
      createdAt: new Date().toLocaleString(),
      lastScanned: null,
    };

    setList([newItem, ...list]);
    setText("");
    setMessage("QR creado");
  }

  async function manualVerify(item) {
    const updated = list.map((qr) =>
      qr.id === item.id
        ? {
            ...qr,
            scanned: true,
            scanCount: qr.scanCount + 1,
            lastScanned: new Date().toLocaleString(),
          }
        : qr
    );
    setList(updated);
    setMessage(
      `Coincide. Escaneado antes: ${item.scanned}. Total: ${item.scanCount + 1}`
    );
  }

  async function startScan() {
    setMessage("Solicitando cámara...");
    setScanning(true);
    const html5QrCode = new Html5Qrcode("reader");
    scannerRef.current = html5QrCode;

    try {
      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 250 },
        async (decodedText) => {
          setMessage("Detectado: " + decodedText);
          const match = list.find((qr) => qr.text === decodedText);
          if (!match) {
            setMessage("No coincide con ningún QR creado aquí");
          } else {
            manualVerify(match);
          }
          await html5QrCode.stop();
          setScanning(false);
        },
        (err) => {}
      );
    } catch (err) {
      console.error(err);
      setMessage("Error iniciando cámara: " + err.message);
      setScanning(false);
    }
  }

  async function stopScan() {
    if (scannerRef.current) {
      await scannerRef.current.stop();
      scannerRef.current.clear();
      scannerRef.current = null;
    }
    setScanning(false);
    setMessage("Escaneo detenido");
  }

  return (
    <div className="p-4 max-w-3xl mx-auto font-sans">
      <h1 className="text-2xl font-bold mb-4">QR Pages</h1>

      <form onSubmit={createQr} className="mb-4">
        <input
          className="border p-2 mr-2"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Texto para QR"
        />
        <button
          className="px-3 py-2 bg-slate-700 text-white rounded"
          type="submit"
        >
          Crear QR
        </button>
      </form>

      <div className="mb-4">
        <button
          className="px-3 py-2 bg-green-600 text-white rounded mr-2"
          onClick={startScan}
          disabled={scanning}
        >
          Iniciar escaneo
        </button>
        <button
          className="px-3 py-2 bg-red-600 text-white rounded"
          onClick={stopScan}
          disabled={!scanning}
        >
          Detener
        </button>
      </div>

      <div id="reader" style={{ width: 300, marginBottom: 12 }}></div>

      <div className="mb-4">{message}</div>

      <h2 className="text-xl font-semibold mb-2">QR registrados</h2>
      <div className="space-y-2">
        {list.map((item) => (
          <div
            key={item.id}
            className="border rounded p-2 flex items-center justify-between"
          >
            <div>
              <div className="font-medium">{item.text}</div>
              <div className="text-sm text-slate-600">
                Creado: {item.createdAt} — Escaneado:{" "}
                {item.scanned ? "Sí" : "No"} — Veces: {item.scanCount}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <img src={item.img} alt="qr" style={{ width: 80, height: 80 }} />
              <button
                className="px-2 py-1 bg-blue-600 text-white rounded"
                onClick={() => manualVerify(item)}
              >
                Verificar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}