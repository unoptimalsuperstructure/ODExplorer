import numpy as np
from math import trunc, isfinite
from numbers import Real

def validate_number(value):
    if isinstance(value, bool) or not isinstance(value, Real):
        raise ValueError("All numerical inputs must be real numbers.")

def validate_inputs(x0, y0, h, x_end):
    for value in (x0, h, x_end):
        validate_number(value)

    y0 = np.asarray(y0)

    if not np.issubdtype(y0.dtype, np.number) or np.issubdtype(y0.dtype, np.complexfloating):
        raise ValueError("Initial conditions must contain real numbers.")

    if not np.all(np.isfinite([x0, h, x_end])) or not np.all(np.isfinite(y0)):
        raise ValueError("All numerical inputs must be finite.")

    if x_end <= x0:
        raise ValueError("x_end must be greater than x0.")
    if not 0 < h <= 1:
        raise ValueError("Step size must be greater than 0 and at most 1.")
    if h > x_end - x0:
        raise ValueError("Step size cannot exceed the integration interval.")

def euler_method(f, x0, y0, h, x_end):
    y0 = np.asarray(y0, dtype=float)
    validate_inputs(x0, y0, h, x_end)
    
    result = [(x0, y0.copy())]
    n_steps = trunc((x_end - x0) / h)

    for _ in range(n_steps):
        y0 += h * f(x0, y0)
        if not np.all(np.isfinite(y0)):
            raise ValueError("Numerical solution overflowed.")
        x0 = round(x0 + h, 10)
        result.append((x0, y0.copy()))

    if (x_end != x0):
        h = x_end - x0
        y0 += h * f(x0, y0)
        if not np.all(np.isfinite(y0)):
            raise ValueError("Numerical solution overflowed.")
        result.append((x_end, y0.copy()))

    return result

def heun_method(f, x0, y0, h, x_end):
    y0 = np.asarray(y0, dtype=float)
    validate_inputs(x0, y0, h, x_end)
        
    result = [(x0, y0.copy())]
    n_steps = trunc((x_end - x0) / h)
    
    for _ in range(n_steps):
        z = y0 + h * f(x0, y0)
        y0 += h/2 * (f(x0, y0) + f(x0 + h, z))
        if not np.all(np.isfinite(y0)):
            raise ValueError("Numerical solution overflowed.")
        x0 = round(x0 + h, 10)
        result.append((x0, y0.copy()))

    if (x_end != x0):
        h = x_end - x0
        z = y0 + h * f(x0, y0)
        y0 += h/2 * (f(x0, y0) + f(x0 + h, z))
        if not np.all(np.isfinite(y0)):
            raise ValueError("Numerical solution overflowed.")
        result.append((x_end, y0.copy()))
    
    return result

def rk4_method(f, x0, y0, h, x_end):
    y0 = np.asarray(y0, dtype=float)
    validate_inputs(x0, y0, h, x_end)
            
    result = [(x0, y0.copy())]
    n_steps = trunc((x_end - x0) / h)
    
    for _ in range(n_steps):
        k1 = f(x0, y0)
        k2 = f(x0 + h/2, y0 + k1 * h/2)
        k3 = f(x0 + h/2, y0 + k2 * h/2)
        k4 = f(x0 + h, y0 + h * k3)
        y0 += h/6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if not np.all(np.isfinite(y0)):
            raise ValueError("Numerical solution overflowed.")
        x0 = round(x0 + h, 10)
        result.append((x0, y0.copy()))

    if (x_end != x0):
        h = x_end - x0
        k1 = f(x0, y0)
        k2 = f(x0 + h/2, y0 + k1 * h/2)
        k3 = f(x0 + h/2, y0 + k2 * h/2)
        k4 = f(x0 + h, y0 + h * k3)
        y0 += h/6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if not np.all(np.isfinite(y0)):
            raise ValueError("Numerical solution overflowed.")
        result.append((x_end, y0.copy()))
    
    return result

def calculate_state_at(f, x_start, y_start, h, x_target, method):
    """Calculate the numerical solution state at x_target."""
    validate_number(x_start)
    validate_number(x_target)
    validate_number(h)

    y_start = np.asarray(y_start)

    if (
        not np.issubdtype(y_start.dtype, np.number)
        or np.issubdtype(y_start.dtype, np.complexfloating)
    ):
        raise ValueError("Initial conditions must contain real numbers.")

    if not np.all(np.isfinite([x_start, x_target, h])) or not np.all(np.isfinite(y_start)):
        raise ValueError("All numerical inputs must be finite.")

    if not 0 < h <= 1:
        raise ValueError("Step size must be greater than 0 and at most 1.")

    if x_target < x_start:
        raise ValueError("Target must not precede the initial point.")

    y_start = y_start.astype(float)

    if x_target == x_start:
        return y_start.copy()

    effective_step = min(h, x_target - x_start)

    points = method(f, x_start, y_start, effective_step, x_target)

    return points[-1][1]