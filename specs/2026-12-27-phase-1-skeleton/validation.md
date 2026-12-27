# Phase 1 Merge Checklist

- [ ] Backend unit tests pass using the command documented in the README.
- [ ] Frontend checks/build pass using the commands documented in the README.
- [ ] A fresh local setup succeeds using only the documented instructions and
      sample environment files.
- [ ] Sample environment files contain placeholders only; no secrets or real
      connection strings are committed.
- [ ] Frontend API calls are centralized in `frontend/src/services/api.js`.
- [ ] Frontend responds at `http://localhost:5173/` with **HTTP 200**:
      `curl -i http://localhost:5173/`
- [ ] FastAPI OpenAPI document responds at `http://localhost:8000/openapi.json`
      with **HTTP 200**:
      `curl -i http://localhost:8000/openapi.json`
- [ ] `GET /health` responds with **HTTP 200** and `{"status":"ok"}`:
      `curl -i http://localhost:8000/health`
- [ ] CORS preflight from the local frontend origin to the API returns **HTTP
      200** and allows `http://localhost:5173`:
      `curl -i -X OPTIONS http://localhost:8000/openapi.json -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: GET"`
