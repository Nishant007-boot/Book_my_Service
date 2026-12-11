(function () {
  const ACCESS_KEY = "bms_access_token";
  const REFRESH_KEY = "bms_refresh_token";

  function getAccessToken() {
    return sessionStorage.getItem(ACCESS_KEY);
  }

  function getRefreshToken() {
    return sessionStorage.getItem(REFRESH_KEY);
  }

  function setTokens(access, refresh) {
    if (access) sessionStorage.setItem(ACCESS_KEY, access);
    if (refresh) sessionStorage.setItem(REFRESH_KEY, refresh);
  }

  function clearAuth() {
    sessionStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
  }

  async function parseResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : null;
    if (!response.ok) {
      const error = new Error(
        data?.detail ||
          data?.message ||
          Object.values(data || {}).flat().join(" ") ||
          "The request could not be completed."
      );
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  async function apiRequest(path, options = {}) {
    const requestOptions = {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(options.headers || {}),
      },
    };
    const access = getAccessToken();
    if (access) requestOptions.headers.Authorization = `Bearer ${access}`;

    let response = await fetch(path, requestOptions);
    if (response.status === 401 && getRefreshToken() && path !== "/api/auth/token/refresh/") {
      try {
        const refreshResponse = await fetch("/api/auth/token/refresh/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh: getRefreshToken() }),
        });
        const refreshData = await parseResponse(refreshResponse);
        setTokens(refreshData.access, refreshData.refresh);
        requestOptions.headers.Authorization = `Bearer ${refreshData.access}`;
        response = await fetch(path, requestOptions);
      } catch {
        clearAuth();
        window.location.href = "/html/login.html";
        throw new Error("Your session has expired. Sign in again.");
      }
    }
    if (
      response.status === 401 &&
      path !== "/api/auth/login/" &&
      path !== "/api/auth/register/" &&
      path !== "/api/auth/token/refresh/"
    ) {
      if (!getRefreshToken()) clearAuth();
      clearAuth();
      window.location.href = "/html/login.html";
    }
    return parseResponse(response);
  }

  async function getCurrentUser() {
    return apiRequest("/api/auth/me/");
  }

  async function login(email, password) {
    const data = await apiRequest("/api/auth/login/", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setTokens(data.access, data.refresh);
    return data;
  }

  async function register(name, email, password) {
    return apiRequest("/api/auth/register/", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
  }

  async function logout() {
    const refresh = getRefreshToken();
    try {
      if (refresh) {
        await apiRequest("/api/auth/logout/", {
          method: "POST",
          body: JSON.stringify({ refresh }),
        });
      }
    } finally {
      clearAuth();
    }
  }

  window.bmsApi = {
    apiRequest,
    getCurrentUser,
    login,
    register,
    logout,
    getAccessToken,
    clearAuth,
  };
})();
