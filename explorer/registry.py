from .odes import (
    ExponentialODE,
    LogisticODE,
    NewtonODE,
    QuadraticODE,
    GompertzODE,
    ReciprocalODE,
    SecondOrderLinearODE,
    BesselODE
)

from .solver import (
    euler_method,
    heun_method,
    rk4_method,
)


ODES = {
    "exponential": ExponentialODE,
    "logistic": LogisticODE,
    "newton": NewtonODE,
    "quadratic": QuadraticODE,
    "gompertz": GompertzODE,
    "reciprocal": ReciprocalODE,
    "second-order-linear": SecondOrderLinearODE,
    "bessel": BesselODE
}


METHODS = {
    "euler-method": euler_method,
    "heun-method": heun_method,
    "rk4-method": rk4_method,
}