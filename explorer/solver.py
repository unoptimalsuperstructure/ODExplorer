from math import trunc, isfinite

def validate_inputs(x0, y0, h, x_end):
    values = (x0, y0, h, x_end)

    if not all(isfinite(value) for value in values):
        raise ValueError("All numerical inputs must be finite.")
    if x_end <= x0:
        raise ValueError("x_end must be greater than x0.")
    if not 0.001 <= h <= 1:
        raise ValueError("Step size must be between 0.001 and 1.")
    if h > x_end - x0:
        raise ValueError("Step size cannot exceed the integration interval.")

def euler_method(f, x0, y0, h, x_end):
    validate_inputs(x0, y0, h, x_end)
    
    result = [(x0, y0)]
    n_steps = trunc((x_end - x0) / h)

    for _ in range(n_steps):
        y0 += h * f(x0, y0)
        x0 = round(x0 + h, 10)
        result.append((x0, y0))

    if (x_end != x0):
        h = x_end - x0
        y0 += h * f(x0, y0)
        result.append((x_end, y0))

    return result

def heun_method(f, x0, y0, h, x_end):
    validate_inputs(x0, y0, h, x_end)

    result = [(x0, y0)]
    n_steps = trunc((x_end - x0) / h)
    
    for _ in range(n_steps):
        z = y0 + h * f(x0, y0)
        y0 += h/2 * (f(x0, y0) + f(x0 + h, z))
        x0 = round(x0 + h, 10)
        result.append((x0, y0))

    if (x_end != x0):
        h = x_end - x0
        z = y0 + h * f(x0, y0)
        y0 += h/2 * (f(x0, y0) + f(x0 + h, z))
        result.append((x_end, y0))
    
    return result

def rk4_method(f, x0, y0, h, x_end):
    validate_inputs(x0, y0, h, x_end)
    
    result = [(x0, y0)]
    n_steps = trunc((x_end - x0) / h)
    
    for _ in range(n_steps):
        k1 = f(x0, y0)
        k2 = f(x0 + h/2, y0 + k1 * h/2)
        k3 = f(x0 + h/2, y0 + k2 * h/2)
        k4 = f(x0 + h, y0 + h * k3)
        y0 += h/6 * (k1 + 2 * k2 + 2 * k3 + k4)
        x0 = round(x0 + h, 10)
        result.append((x0, y0))

    if (x_end != x0):
        h = x_end - x0
        k1 = f(x0, y0)
        k2 = f(x0 + h/2, y0 + k1 * h/2)
        k3 = f(x0 + h/2, y0 + k2 * h/2)
        k4 = f(x0 + h, y0 + h * k3)
        y0 += h/6 * (k1 + 2 * k2 + 2 * k3 + k4)
        result.append((x_end, y0))
    
    return result