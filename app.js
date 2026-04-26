import {
  auth,
  db,
  ADMIN_EMAIL,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  doc,
  setDoc,
  getDoc,
  addDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot,
  getDocs,
} from "./firebase-config.js";

let currentUser = null;

const $ = (id) => document.getElementById(id);
const page = location.pathname.split("/").pop() || "index.html";

function rupiah(n) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(n || 0));
}

function setMsg(text, ok = true) {
  const el = $("message");
  if (!el) return;
  el.textContent = text;
  el.style.color = ok ? "#bbf7d0" : "#fecaca";
}

function txId() {
  return new URLSearchParams(location.search).get("id");
}

onAuthStateChanged(auth, async (user) => {
  currentUser = user;

  const protectedPage = document.body.dataset.protected === "true";
  if (protectedPage && !user) {
    location.href = "login.html";
    return;
  }

  if (page === "login.html" && user) {
    location.href = "dashboard.html";
    return;
  }

  if (document.body.dataset.admin === "true" && user?.email !== ADMIN_EMAIL) {
    alert("Halaman admin hanya untuk email admin.");
    location.href = "dashboard.html";
    return;
  }

  if (!user) return;

  if (page === "dashboard.html") loadDashboard();
  if (page === "profile.html") loadProfile();
  if (page === "transaction.html") loadTransaction();
  if (page === "chat.html") loadChat();
  if (page === "admin.html") loadAdmin();
});

$("registerBtn")?.addEventListener("click", async () => {
  try {
    const email = $("email").value.trim();
    const pass = $("password").value;
    const cred = await createUserWithEmailAndPassword(auth, email, pass);

    await setDoc(doc(db, "users", cred.user.uid), {
      email,
      createdAt: serverTimestamp(),
    });

    location.href = "dashboard.html";
  } catch (err) {
    let pesan = "Terjadi kesalahan. Coba lagi.";

    if (err.code === "auth/invalid-credential") {
      pesan = "Email atau password salah.";
    } else if (err.code === "auth/user-not-found") {
      pesan = "Akun tidak ditemukan.";
    } else if (err.code === "auth/wrong-password") {
      pesan = "Password salah.";
    } else if (err.code === "auth/invalid-email") {
      pesan = "Format email tidak valid.";
    }

    setMsg(pesan, false);
  }
});

$("loginBtn")?.addEventListener("click", async () => {
  try {
    await signInWithEmailAndPassword(
      auth,
      $("email").value.trim(),
      $("password").value,
    );
    location.href = "dashboard.html";
  } catch (err) {
    setMsg(err.message, false);
  }
});

$("logoutBtn")?.addEventListener("click", async () => {
  await signOut(auth);
  location.href = "login.html";
});

$("createTransactionBtn")?.addEventListener("click", async () => {
  try {
    const myRole = $("myRole").value;
    const partnerEmail = $("partnerEmail").value.trim().toLowerCase();
    const myEmail = currentUser.email.toLowerCase();

    const data = {
      creatorUid: currentUser.uid,
      creatorEmail: myEmail,
      partnerEmail,
      participants: [myEmail, partnerEmail],
      buyerEmail: myRole === "buyer" ? myEmail : partnerEmail,
      sellerEmail: myRole === "seller" ? myEmail : partnerEmail,
      itemName: $("itemName").value.trim(),
      price: Number($("price").value),
      sellerName: $("sellerName").value.trim(),
      buyerName: $("buyerName").value.trim(),
      sellerWa: $("sellerWa").value.trim(),
      buyerWa: $("buyerWa").value.trim(),
      payment: $("payment").value,
      category: $("category").value,
      status: "Menunggu pembayaran pembeli",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (
      !data.partnerEmail ||
      !data.itemName ||
      !data.price ||
      !data.sellerName ||
      !data.buyerName
    ) {
      setMsg(
        "Lengkapi email lawan transaksi, barang, harga, nama seller, dan nama buyer.",
        false,
      );
      return;
    }

    const ref = await addDoc(collection(db, "transactions"), data);
    location.href = `transaction.html?id=${ref.id}`;
  } catch (err) {
    setMsg(err.message, false);
  }
});

function loadDashboard() {
  const list = $("transactionList");
  const q = query(
    collection(db, "transactions"),
    where("participants", "array-contains", currentUser.email.toLowerCase()),
  );

  onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        list.innerHTML = `<p class="muted">Belum ada transaksi.</p>`;
        return;
      }

      list.innerHTML = snap.docs
        .map((d) => {
          const t = d.data();
          return `
        <a class="item" href="transaction.html?id=${d.id}">
          <div>
            <b>${t.itemName || "Transaksi"}</b>
            <p>${rupiah(t.price)} • ${t.category || "-"}</p>
            <small>${t.status || "-"}</small>
          </div>
          <span>Detail →</span>
        </a>
      `;
        })
        .join("");
    },
    (err) => {
      list.innerHTML = `<p class="message">Error: ${err.message}</p>`;
    },
  );
}

function loadTransaction() {
  const id = txId();
  if (!id) return (location.href = "dashboard.html");

  $("chatLink").href = `chat.html?id=${id}`;

  const ref = doc(db, "transactions", id);
  onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        $("txDetail").innerHTML = "Transaksi tidak ditemukan.";
        return;
      }

      const t = snap.data();
      $("txTitle").textContent = t.itemName || "Transaksi";
      $("txStatus").textContent = t.status || "-";
      $("txDetail").innerHTML = `
  <div class="detail-row"><b>Kode Transaksi</b>${id}</div>
  <div class="detail-row"><b>Barang/Akun</b>${t.itemName}</div>
  <div class="detail-row"><b>Harga</b>${rupiah(t.price)}</div>
  <div class="detail-row"><b>Kategori</b>${t.category}</div>
  <div class="detail-row"><b>Penjual</b>${t.sellerName}<br>${t.sellerEmail}</div>
  <div class="detail-row"><b>Pembeli</b>${t.buyerName}<br>${t.buyerEmail}</div>
  <div class="detail-row"><b>WA Penjual</b>${t.sellerWa}</div>
  <div class="detail-row"><b>WA Pembeli</b>${t.buyerWa}</div>
  <div class="detail-row"><b>Pembayaran</b>${t.payment}</div>
`;

      updateTimeline(t.status || "");
    },
    (err) => setMsg(err.message, false),
  );

  $("buyerPaidBtn").onclick = () =>
    updateTxStatus(id, "Pembeli sudah bayar - pembayaran sedang dicek admin");
  $("sellerSentBtn").onclick = () =>
    updateTxStatus(
      id,
      "Seller sudah mengirim barang/data - menunggu konfirmasi pembeli",
    );
  $("buyerDoneBtn").onclick = () =>
    updateTxStatus(
      id,
      "Pembeli konfirmasi selesai - menunggu admin melepas dana",
    );
}

async function updateTxStatus(id, status) {
  try {
    await updateDoc(doc(db, "transactions", id), {
      status,
      updatedAt: serverTimestamp(),
    });
    setMsg("Status berhasil diupdate.");
  } catch (err) {
    setMsg(err.message, false);
  }
}

function loadChat() {
  const id = txId();
  if (!id) return (location.href = "dashboard.html");
  $("backTx").href = `transaction.html?id=${id}`;

  const messagesRef = collection(db, "transactions", id, "messages");
  const q = query(messagesRef, orderBy("createdAt", "asc"));

  onSnapshot(q, (snap) => {
    const box = $("chatMessages");
    if (snap.empty) {
      box.innerHTML = `<p class="muted">Belum ada pesan.</p>`;
      return;
    }

    box.innerHTML = snap.docs
      .map((d) => {
        const m = d.data();
        const mine = m.senderEmail === currentUser.email;
        return `
        <div class="bubble ${mine ? "mine" : ""}">
          <b>${m.senderEmail}</b>
          <p>${m.text}</p>
        </div>
      `;
      })
      .join("");
    box.scrollTop = box.scrollHeight;
  });

  $("sendChatBtn").onclick = sendChat;
  $("chatText").addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendChat();
  });

  async function sendChat() {
    const text = $("chatText").value.trim();
    if (!text) return;

    await addDoc(messagesRef, {
      text,
      senderUid: currentUser.uid,
      senderEmail: currentUser.email,
      createdAt: serverTimestamp(),
    });
    $("chatText").value = "";
  }
}

async function loadProfile() {
  const ref = doc(db, "users", currentUser.uid);
  const snap = await getDoc(ref);
  const p = snap.exists() ? snap.data() : {};

  [
    "fullName",
    "username",
    "whatsapp",
    "city",
    "district",
    "postalCode",
    "address",
  ].forEach((id) => {
    if ($(id)) $(id).value = p[id] || "";
  });
}

$("saveProfileBtn")?.addEventListener("click", async () => {
  try {
    await setDoc(
      doc(db, "users", currentUser.uid),
      {
        email: currentUser.email,
        fullName: $("fullName").value.trim(),
        username: $("username").value.trim().toLowerCase(),
        whatsapp: $("whatsapp").value.trim(),
        city: $("city").value.trim(),
        district: $("district").value.trim(),
        postalCode: $("postalCode").value.trim(),
        address: $("address").value.trim(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    setMsg("Profile berhasil disimpan.");
  } catch (err) {
    setMsg(err.message, false);
  }
});

function loadAdmin() {
  const list = $("adminList");
  const q = query(collection(db, "transactions"));

  onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        list.innerHTML = `<p class="muted">Belum ada transaksi.</p>`;
        return;
      }

      list.innerHTML = snap.docs
        .map((d) => {
          const t = d.data();
          return `
        <div class="item adminitem">
          <div>
            <b>${t.itemName || "Transaksi"}</b>
            <p>${rupiah(t.price)} • ${t.buyerEmail} ↔ ${t.sellerEmail}</p>
            <small>${t.status || "-"}</small>
          </div>
          <div class="adminbuttons">
            <button onclick="window.adminUpdate('${d.id}','Pembayaran sedang dicek admin')">Cek Bayar</button>
            <button onclick="window.adminUpdate('${d.id}','Dana diterima admin - seller silakan kirim barang/data')">Dana Masuk</button>
            <button onclick="window.adminUpdate('${d.id}','Dana dilepas ke penjual - transaksi selesai')">Lepas Dana</button>
          </div>
        </div>
      `;
        })
        .join("");
    },
    (err) => {
      list.innerHTML = `<p class="message">Error: ${err.message}</p>`;
    },
  );
}

window.adminUpdate = async (id, status) => {
  try {
    await updateDoc(doc(db, "transactions", id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    alert(err.message);
  }
};

function updateTimeline(status) {
  const steps = ["step1", "step2", "step3", "step4", "step5"];
  steps.forEach((id) =>
    document.getElementById(id)?.classList.remove("active"),
  );

  let active = 1;
  let instruction = "Pembeli silakan melakukan pembayaran ke admin rekber.";

  if (status.includes("sudah bayar") || status.includes("dicek admin")) {
    active = 2;
    instruction =
      "Admin sedang mengecek pembayaran. Seller harap menunggu konfirmasi admin.";
  }

  if (status.includes("Dana diterima")) {
    active = 3;
    instruction =
      "Dana sudah diterima admin. Seller silakan kirim barang/data ke pembeli.";
  }

  if (status.includes("Seller sudah mengirim")) {
    active = 4;
    instruction =
      "Pembeli silakan cek barang/data. Jika sudah sesuai, klik konfirmasi selesai.";
  }

  if (status.includes("selesai") || status.includes("Dana dilepas")) {
    active = 5;
    instruction = "Transaksi selesai. Dana sudah dilepas ke penjual.";
  }

  for (let i = 1; i <= active; i++) {
    document.getElementById("step" + i)?.classList.add("active");
  }

  const box = document.getElementById("nextInstruction");
  if (box) box.textContent = instruction;
}
