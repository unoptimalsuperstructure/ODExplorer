import numpy as np
import pytest

from ..odes import (
    LogisticODE,
    QuadraticODE,
    SecondOrderLinearODE,
    ExponentialForcing,
    BesselODE,
)

from ..solver import (
    calculate_state_at,
    euler_method,
    heun_method,
    rk4_method,
)

methods = [euler_method, heun_method, rk4_method]

@pytest.mark.parametrize("method", methods)
@pytest.mark.parametrize(
    "x0, y0, h, x_end",
    [
        (1, 1, 0.01, 1),       # x_end == x0
        (2, 1, 0.01, 1),       # x_end < x0
        (0, 1, -0.1, 1),       # h is not > 0
        (0, 1, 1.1, 2),        # h too large
        (0, 1, 0.5, 0.4),      # h exceeds interval
        (np.inf, 1, 0.1, 1),   # non-finite x0
        (0, 1, np.inf, 1),     # non-finite h
        (0, 1, 0.1, np.nan),   # non-finite x_end
        (0, np.nan, 0.1, 1),   # non-finite initial state
    ],
)
def test_invalid_inputs(method, x0, y0, h, x_end):
    with pytest.raises(ValueError):
        method(lambda x, y: y, x0, y0, h, x_end)


@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.01, 0.02),
        (heun_method, 0.01, 0.001),
        (rk4_method, 0.1, 0.00001),
    ],
)
def test_exponential_solution(method, h, tolerance):
    result = method(
        lambda x, y: y,
        x0=0,
        y0=1,
        h=h,
        x_end=1,
    )

    assert abs(result[-1][1] - np.e) < tolerance

@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.01, 0.001),
        (heun_method, 0.01, 0.0001),
        (rk4_method, 0.1, 0.0001),
    ],
)
def test_logistic_solution(method, h, tolerance):
    ode = LogisticODE({"r": 5, "K": 100})

    result = method(
        ode.derivative,
        x0=0,
        y0=1,
        h=h,
        x_end=3,
    )

    expected = 100 / (1 + 99 * np.exp(-15))

    assert abs(result[-1][1] - expected) < tolerance

@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.001, 1.2),
        (heun_method, 0.001, 0.005),
        (rk4_method, 0.001, 0.000001),
    ],
)
def test_quadratic_solution(method, h, tolerance):
    ode = QuadraticODE()

    result = method(
        ode.derivative,
        x0=0,
        y0=1,
        h=h,
        x_end=0.95,
    )

    expected = 20

    assert abs(result[-1][1] - expected) < tolerance

@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.01, 0.02),
        (heun_method, 0.01, 0.001),
        (rk4_method, 0.1, 0.00001),
    ],
)
def test_kirchhoff_solution(method, h, tolerance):
    forcing = ExponentialForcing({"A": 6, "k": -2})

    ode = SecondOrderLinearODE(
        parameters={"a": 1, "b": 4, "c": 4},
        forcing=forcing,
    )

    result = method(
        ode.derivative,
        x0=0,
        y0=np.array([6, 6]),
        h=h,
        x_end=3,
    )

    expected = np.array([
        np.exp(-6) * (6 + 18 * 3 + 3 * 3**2),
        np.exp(-6) * (6 - 30 * 3 - 6 * 3**2),
    ])

    np.testing.assert_allclose(
        result[-1][1],
        expected,
        rtol=0,
        atol=tolerance,
    )

@pytest.mark.parametrize(
    "method, h, tolerance",
    [
        (euler_method, 0.01, 0.005),
        (heun_method, 0.01, 0.0001),
        (rk4_method, 0.1, 0.00001),
    ],
)
def test_bessel_solution(method, h, tolerance):
    ode = BesselODE({"nu": 0.5})

    y0 = np.sin(1)
    dy0 = np.cos(1) - 0.5 * np.sin(1)

    result = method(
        ode.derivative,
        x0=1,
        y0=np.array([y0, dy0]),
        h=h,
        x_end=3,
    )

    expected = np.array([
        np.sin(3) / np.sqrt(3),
        np.cos(3) / np.sqrt(3) - np.sin(3) / (2 * 3**1.5),
    ])

    np.testing.assert_allclose(
        result[-1][1],
        expected,
        rtol=0,
        atol=tolerance,
    )

@pytest.mark.parametrize("method", methods)
@pytest.mark.parametrize(
    "h, expected_points",
    [
        (0.25, 5),       # Exact divisibility
        (0.3, 5),        # Ordinary remainder
        (0.142857, 9),   # Tiny remainder
        (0.0001, 10001), # Small step size
    ],
)
def test_endpoint_handling(method, h, expected_points):
    result = method(
        lambda x, y: 1,
        x0=0,
        y0=0,
        h=h,
        x_end=1,
    )

    assert len(result) == expected_points
    assert result[-1][0] == 1
    assert result[-1][1] == pytest.approx(1)


class TestCalculateStateAt:

    @pytest.mark.parametrize("method", methods)
    def test_initial_point(self, method):
        initial_state = np.array([1.0, 2.0])

        result = calculate_state_at(
            lambda x, y: y,
            0,
            initial_state,
            0.1,
            0,
            method,
        )

        np.testing.assert_array_equal(result, initial_state)
        assert result is not initial_state

    @pytest.mark.parametrize("method", methods)
    def test_multiple_steps(self, method):
        result = calculate_state_at(
            lambda x, y: 1,
            0,
            0,
            0.1,
            0.5,
            method,
        )

        assert result == pytest.approx(0.5)

    @pytest.mark.parametrize("method", methods)
    def test_shorter_interval_than_step_size(self, method):
        result = calculate_state_at(
            lambda x, y: 1,
            0,
            0,
            0.1,
            0.05,
            method,
        )

        assert result == pytest.approx(0.05)

    @pytest.mark.parametrize("method", methods)
    def test_small_step_size(self, method):
        result = calculate_state_at(
            lambda x, y: 1,
            0,
            0,
            0.0001,
            0.0005,
            method,
        )

        assert result == pytest.approx(0.0005)

    @pytest.mark.parametrize("method", methods)
    def test_second_order_state(self, method):
        result = calculate_state_at(
            lambda x, y: np.array([y[1], 0]),
            0,
            np.array([1.0, 2.0]),
            0.1,
            0.5,
            method,
        )

        np.testing.assert_allclose(result, [2.0, 2.0])

    @pytest.mark.parametrize("method", methods)
    def test_target_before_initial_point(self, method):
        with pytest.raises(ValueError):
            calculate_state_at(
                lambda x, y: y,
                1,
                1,
                0.1,
                0,
                method,
            )

    @pytest.mark.parametrize("method", methods)
    @pytest.mark.parametrize(
        "x_start, y_start, h, x_target",
        [
            (True, 1, 0.1, 1),
            (0, 1, True, 1),
            (0, 1, 0.1, True),
            (np.inf, 1, 0.1, 1),
            (0, np.nan, 0.1, 1),
            (0, 1, np.inf, 1),
            (0, 1, 0.1, np.nan),
            (0, 1, -0.1, 1),
            (0, 1, 1.1, 1),
        ],
    )
    def test_invalid_inputs(self, method, x_start, y_start, h, x_target):
        with pytest.raises(ValueError):
            calculate_state_at(
                lambda x, y: y,
                x_start,
                y_start,
                h,
                x_target,
                method,
            )

    @pytest.mark.parametrize("method", methods)
    @pytest.mark.parametrize(
        "initial_state",
        [
            np.array([1 + 2j]),
            np.array([True]),
            np.array(["1"]),
        ],
    )
    def test_non_real_initial_state(self, method, initial_state):
        with pytest.raises(ValueError):
            calculate_state_at(
                lambda x, y: y,
                0,
                initial_state,
                0.1,
                1,
                method,
            )