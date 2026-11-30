// Small fetch wrapper for the Smart Campus API.
class ApiError extends Error {
  constructor(status, message, data) { super(message); this.status = status; this.data = data || null; }
}

const Api = {
  token: null,

  base() {
    let saved = null;
    try { saved = localStorage.getItem("scApiBase"); } catch (e) {}
    if (saved === "http://10.0.2.2/smartcampus-api/api") {
      saved = window.SC_CONFIG.apiBase;
      this.setBase(saved);
    }
    return (saved || window.SC_CONFIG.apiBase).replace(/\/+$/, "");
  },

  setBase(url) {
    try {
      if (url) localStorage.setItem("scApiBase", url.trim());
      else localStorage.removeItem("scApiBase");
    } catch (e) {}
  },

  async request(method, path, body) {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (this.token) {
      headers["Authorization"] = "Bearer " + this.token;
      headers["X-Auth-Token"] = this.token;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let res;
    try {
      res = await fetch(this.base() + "/index.php" + path, {
        method, headers, signal: controller.signal,
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch (e) {
      console.error("Campus API request failed:", e.name, e.message, this.base() + "/index.php" + path);
      throw new ApiError(0, "Cannot reach the campus server at " + this.base() + ". " + (e.name === "AbortError" ? "The request timed out." : e.message) + " Check that XAMPP (Apache + MySQL) is running and the server address is correct.");
    } finally {
      clearTimeout(timer);
    }
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      throw new ApiError(res.status, (data && data.error) || "The server returned an unexpected response (" + res.status + ").", data);
    }
    return data;
  },

  async upload(path, form) {
    const headers = { Accept: "application/json" };
    if (this.token) {
      headers["Authorization"] = "Bearer " + this.token;
      headers["X-Auth-Token"] = this.token;
    }
    let res;
    try {
      res = await fetch(this.base() + "/index.php" + path, { method: "POST", headers, body: form });
    } catch (e) {
      throw new ApiError(0, "Could not connect to the campus server.");
    }
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new ApiError(res.status, (data && data.error) || "The server could not save this upload.");
    return data;
  },

  async downloadFile(path, filename) {
    if (window.AndroidBridge && window.AndroidBridge.downloadFile) {
      window.AndroidBridge.downloadFile(this.base() + "/index.php" + path, this.token || "");
      return;
    }
    const headers = {};
    if (this.token) {
      headers["Authorization"] = "Bearer " + this.token;
      headers["X-Auth-Token"] = this.token;
    }
    let res;
    try {
      res = await fetch(this.base() + "/index.php" + path, { headers });
    } catch (e) {
      throw new ApiError(0, "Could not connect to the campus server.");
    }
    if (!res.ok) {
      let data = null;
      try { data = await res.json(); } catch (e) {}
      throw new ApiError(res.status, (data && data.error) || "The file could not be downloaded.");
    }
    const blob = await res.blob();
    if (!filename) {
      const disposition = res.headers.get("Content-Disposition") || "";
      const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i);
      const plain = disposition.match(/filename="([^"]+)"/i);
      filename = encoded ? decodeURIComponent(encoded[1]) : (plain ? plain[1] : "campus-file");
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename || "campus-file";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },

  get(path) { return this.request("GET", path); },
  post(path, body) { return this.request("POST", path, body || {}); },
  put(path, body) { return this.request("PUT", path, body || {}); }
};

window.Api = Api;
window.ApiError = ApiError;
