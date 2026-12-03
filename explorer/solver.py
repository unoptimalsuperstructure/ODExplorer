def euler_method(f, x0, y0, h, x_end):
    result = [(x0, y0)]
    n_steps = round((x_end - x0) / h)

    for _ in range(n_steps):
        y0 += h * f(x0, y0)
        x0 += h
        result.append((x0, y0))

    return result

def heun_method(f, x0, y0, h, x_end):
    result = [(x0, y0)]
    n_steps = round((x_end - x0) / h)
    
    for _ in range(n_steps):
        z = y0 + h * f(x0, y0)
        y0 += h/2 * (f(x0, y0) + f(x0 + h, z))
        x0 += h
        result.append((x0, y0))
    
    return result

def rk4_method(f, x0, y0, h, x_end):
    result = [(x0, y0)]
    n_steps = round((x_end - x0) / h)
    
    for _ in range(n_steps):
        k1 = f(x0, y0)
        k2 = f(x0 + h/2, y0 + k1 * h/2)
        k3 = f(x0 + h/2, y0 + k2 * h/2)
        k4 = f(x0 + h, y0 + h * k3)
        y0 += h/6 * (k1 + 2 * k2 + 2 * k3 + k4)
        x0 += h
        result.append((x0, y0))
    
    return result