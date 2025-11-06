import axios, { AxiosError, AxiosResponse } from "axios";

const axiosClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000", // Backend runs on port 8000
  headers: {
    "Content-Type": "application/json",
  },
  // Avoid long hangs when the backend is down
  timeout: 4000,
});

// Add request interceptor to inject token
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token"); // or your token key
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to catch invalid tokens
axiosClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;

    // Handle invalid/expired token
    if (status === 401 || status === 403) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }

    // If backend is unreachable (Network Error / timeout), provide safe mock data
    if (!error.response) {
      const cfg = error.config || {};
      const url = (cfg.url || "").replace(/^https?:\/\/[^/]+/, "");
      const method = (cfg.method || 'get').toLowerCase();

      const ok = (data: any): AxiosResponse => ({
        data,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: cfg,
      });

      // Only intercept simple GETs to known dashboard endpoints
      if (method === 'get') {
        if (url === '/summary') {
          return Promise.resolve(
            ok({
              totalCallsToday: 0,
              callsChangePercent: 0,
              activeAgents: 0,
              totalAgents: 0,
              avgDuration: 0,
              totalSeconds: 0,
              outboundCalls: 0,
            })
          );
        }
        if (url === '/call-stats') {
          const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
          return Promise.resolve(
            ok(days.map((d) => ({ name: d, inbound: 0, outbound: 0 })))
          );
        }
        if (url === '/recent-calls') {
          return Promise.resolve(
            ok([])
          );
        }
        if (url === '/agent-status') {
          return Promise.resolve(
            ok([{ status: 'AVAILABLE', count: 0, total: 0 }])
          );
        }
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
