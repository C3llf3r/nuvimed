from fastapi import HTTPException


def bad_request(detail: str = "Solicitud invalida") -> HTTPException:
    return HTTPException(status_code=400, detail=detail)


def unauthorized(detail: str = "No autorizado") -> HTTPException:
    return HTTPException(status_code=401, detail=detail)


def forbidden(detail: str = "Acceso denegado") -> HTTPException:
    return HTTPException(status_code=403, detail=detail)


def not_found(detail: str = "No encontrado") -> HTTPException:
    return HTTPException(status_code=404, detail=detail)


def conflict(detail: str = "Conflicto") -> HTTPException:
    return HTTPException(status_code=409, detail=detail)
