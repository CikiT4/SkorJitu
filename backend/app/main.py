from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router
from app.core.config import allowed_origins
from app.utils.errors import error_body, safe_validation_fields

app = FastAPI(title="SkorJitu API", version="0.1.0")


@app.middleware("http")
async def safe_errors_and_no_store(request: Request, call_next):
    try:
        response = await call_next(request)
    except Exception:  # nothing about the request is logged or returned
        response = JSONResponse(status_code=500, content=error_body(
            "internal_error", "The analysis could not be completed."))
    response.headers["Cache-Control"] = "no-store"
    return response


# added last so it is outermost and error responses keep their CORS headers
app.add_middleware(CORSMiddleware, allow_origins=allowed_origins(),
                   allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError):
    return JSONResponse(status_code=422, content=error_body(
        "invalid_input", "Some fields are invalid.", safe_validation_fields(exc.errors())))


app.include_router(router)
