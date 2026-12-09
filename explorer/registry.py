from .solver import euler_method, heun_method, rk4_method
from .functions import exponential, logistic

METHODS = {
    "euler-method": euler_method,
    "heun-method": heun_method,
    "rk4-method": rk4_method,
}

ODES = {
    "exponential": {
        "factory": exponential,
        "parameters": {"k"},
    },
    "logistic": {
        "factory": logistic,
        "parameters": {"r", "K"},
    },
}