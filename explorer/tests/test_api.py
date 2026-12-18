
import json

import pytest
from django.test import Client
from django.urls import reverse


@pytest.fixture
def client():
    return Client()


@pytest.fixture
def calculate_url():
    return reverse("explorer:api_calculate")

@pytest.fixture
def taylor_url():
    return reverse("explorer:api_taylor")

def make_taylor_payload(
    ode, parameters, initial_y, method="rk4-method",
    x0=1.1, degree=5
):
    payload = make_payload(
        ode, parameters, initial_y, method
    )

    payload["x0"] = x0
    payload["degree"] = degree

    return payload

# One valid request for every registered ODE.
ODE_CASES = [
    (
        "exponential",
        {"k": 1},
        1,
    ),
    (
        "logistic",
        {"r": 1, "K": 10},
        2,
    ),
    (
        "newton",
        {"k": 1, "T_a": 20},
        30,
    ),
    (
        "quadratic",
        {},
        1,
    ),
    (
        "gompertz",
        {"r": 1, "K": 10},
        2,
    ),
    (
        "reciprocal",
        {},
        1,
    ),
    (
        "second-order-linear",
        {"a": 1, "b": 0, "c": 1},
        [1, 0],
    ),
    (
        "bessel",
        {"nu": 0.5},
        [1, 0],
    ),
]


def make_payload(ode, parameters, initial_y, method="rk4-method"):
    payload = {
        "ode": ode,
        "method": method,
        "initial_x": 1,
        "initial_y": initial_y,
        "step_size": 0.1,
        "x_end": 1.2,
        "parameters": parameters,
    }

    if ode == "second-order-linear":
        payload["forcing"] = {
            "type": "polynomial",
            "parameters": {"p": 0, "q": 0, "r": 0},
        }

    return payload


@pytest.mark.parametrize(
    "ode, parameters, initial_y",
    ODE_CASES,
)
def test_registered_odes_can_be_calculated(
    client, calculate_url, ode, parameters, initial_y
):
    payload = make_payload(ode, parameters, initial_y)

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 200

    data = response.json()
    assert "points" in data
    assert len(data["points"]) == 3
    assert data["points"][0][0] == 1
    assert data["points"][-1][0] == 1.2


@pytest.mark.parametrize(
    "method",
    ["euler-method", "heun-method", "rk4-method"],
)
def test_registered_methods_can_be_used(client, calculate_url, method):
    payload = make_payload(
        "exponential",
        {"k": 1},
        1,
        method=method,
    )

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 200
    assert len(response.json()["points"]) == 3


def test_unknown_ode_is_rejected(client, calculate_url):
    payload = make_payload("unknown", {}, 1)

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()


def test_unknown_method_is_rejected(client, calculate_url):
    payload = make_payload(
        "exponential",
        {"k": 1},
        1,
        method="unknown",
    )

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()


def test_get_request_is_rejected(client, calculate_url):
    response = client.get(calculate_url)

    assert response.status_code == 405
    assert "error" in response.json()


def test_invalid_json_is_rejected(client, calculate_url):
    response = client.post(
        calculate_url,
        data="{invalid json",
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()

@pytest.mark.parametrize(
    "missing_field",
    [
        "ode",
        "method",
        "initial_x",
        "initial_y",
        "step_size",
        "x_end",
        "parameters",
    ],
)
def test_missing_required_field(client, calculate_url, missing_field):
    payload = make_payload("exponential", {"k": 1}, 1)
    del payload[missing_field]

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()

@pytest.mark.parametrize(
    "parameters",
    [
        None,
        [],
        "not an object",
        123,
    ],
)
def test_parameters_must_be_object(client, calculate_url, parameters):
    payload = make_payload("exponential", {"k": 1}, 1)
    payload["parameters"] = parameters

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()

@pytest.mark.parametrize(
    "parameters",
    [
        {},
        {"k": 1, "extra": 2},
    ],
)
def test_invalid_ode_parameters(client, calculate_url, parameters):
    payload = make_payload("exponential", parameters, 1)

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()

def test_unknown_forcing_function(client, calculate_url):
    payload = make_payload(
        "second-order-linear",
        {"a": 1, "b": 0, "c": 1},
        [1, 0],
    )
    payload["forcing"]["type"] = "unknown"

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()


def test_missing_forcing_data(client, calculate_url):
    payload = make_payload(
        "second-order-linear",
        {"a": 1, "b": 0, "c": 1},
        [1, 0],
    )
    del payload["forcing"]

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()

def test_bessel_singularity_returns_400(client, calculate_url):
    payload = make_payload(
        "bessel",
        {"nu": 0.5},
        [1, 0],
    )
    payload["initial_x"] = 0
    payload["x_end"] = 1

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert isinstance(response.json()["error"], str)


def test_reciprocal_singularity_returns_400(client, calculate_url):
    payload = make_payload(
        "reciprocal",
        {},
        1,
    )
    payload["initial_x"] = -1
    payload["step_size"] = 1
    payload["x_end"] = 1

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()

@pytest.mark.parametrize(
    "field, value",
    [
        ("initial_x", float("inf")),
        ("initial_x", float("-inf")),
        ("initial_x", float("nan")),
        ("step_size", float("inf")),
        ("step_size", float("nan")),
        ("x_end", float("inf")),
        ("x_end", float("-inf")),
        ("x_end", float("nan")),
        ("initial_y", float("inf")),
        ("initial_y", float("-inf")),
        ("initial_y", float("nan")),
    ],
)
def test_non_finite_inputs_are_rejected(client, calculate_url, field, value):
    payload = make_payload("exponential", {"k": 1}, 1)
    payload[field] = value

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()

@pytest.mark.parametrize(
    "ode, parameters, initial_y",
    [
        ("exponential", {"k": float("inf")}, 1),
        ("exponential", {"k": float("nan")}, 1),
        ("logistic", {"r": 1, "K": float("inf")}, 2),
        ("logistic", {"r": 1, "K": float("nan")}, 2),
        ("gompertz", {"r": 1, "K": float("inf")}, 2),
        ("gompertz", {"r": 1, "K": float("nan")}, 2),
        ("bessel", {"nu": float("inf")}, [1, 0]),
        ("bessel", {"nu": float("nan")}, [1, 0]),
    ],
)
def test_non_finite_parameters_are_rejected(
    client, calculate_url, ode, parameters, initial_y
):
    payload = make_payload(ode, parameters, initial_y)

    response = client.post(
        calculate_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()


# Taylor approximation tests


def test_first_order_taylor_approximation(client, taylor_url):
    payload = make_taylor_payload(
        "exponential",
        {"k": 1},
        1,
    )

    response = client.post(
        taylor_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 200

    data = response.json()

    assert data["x0"] == 1.1
    assert data["degree"] == 5

    coefficients = data["coefficients"]

    assert len(coefficients) == 6
    assert coefficients[0] == pytest.approx(coefficients[1])
    assert coefficients[2] == pytest.approx(coefficients[0] / 2)
    assert coefficients[3] == pytest.approx(coefficients[0] / 6)


def test_second_order_taylor_approximation(client, taylor_url):
    payload = make_taylor_payload(
        "second-order-linear",
        {"a": 1, "b": 0, "c": 1},
        [1, 0],
    )

    response = client.post(
        taylor_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 200

    data = response.json()

    assert data["degree"] == 5
    assert len(data["coefficients"]) == 6
    assert all(
        isinstance(value, (int, float))
        for value in data["coefficients"]
    )


@pytest.mark.parametrize(
    "missing_field",
    ["x0", "degree"],
)
def test_missing_taylor_field(client, taylor_url, missing_field):
    payload = make_taylor_payload(
        "exponential",
        {"k": 1},
        1,
    )
    del payload[missing_field]

    response = client.post(
        taylor_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()


@pytest.mark.parametrize(
    "degree",
    [
        0,
        11,
        -1,
        1.5,
        "5",
        True,
        None,
    ],
)
def test_invalid_taylor_degree(client, taylor_url, degree):
    payload = make_taylor_payload(
        "exponential",
        {"k": 1},
        1,
        degree=degree,
    )

    response = client.post(
        taylor_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()


@pytest.mark.parametrize(
    "x0",
    [0.9, 1.3],
)
def test_taylor_centre_outside_interval(client, taylor_url, x0):
    payload = make_taylor_payload(
        "exponential",
        {"k": 1},
        1,
        x0=x0,
    )

    response = client.post(
        taylor_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()


@pytest.mark.parametrize(
    "x0",
    [1, 1.2],
)
def test_taylor_centre_at_interval_boundary(client, taylor_url, x0):
    payload = make_taylor_payload(
        "exponential",
        {"k": 1},
        1,
        x0=x0,
    )

    response = client.post(
        taylor_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 200


@pytest.mark.parametrize(
    "x0",
    [
        "1.1",
        None,
        True,
        float("inf"),
        float("-inf"),
        float("nan"),
    ],
)
def test_invalid_taylor_centre(client, taylor_url, x0):
    payload = make_taylor_payload(
        "exponential",
        {"k": 1},
        1,
        x0=x0,
    )

    response = client.post(
        taylor_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()


def test_bessel_taylor_singularity_returns_400(client, taylor_url):
    payload = make_taylor_payload(
        "bessel",
        {"nu": 0.5},
        [1, 0],
        x0=0,
    )
    payload["initial_x"] = 0
    payload["x_end"] = 1

    response = client.post(
        taylor_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert isinstance(response.json()["error"], str)


def test_reciprocal_taylor_singularity_returns_400(client, taylor_url):
    payload = make_taylor_payload(
        "reciprocal",
        {},
        1,
        x0=0,
    )
    payload["initial_x"] = -1
    payload["step_size"] = 1
    payload["x_end"] = 1

    response = client.post(
        taylor_url,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 400
    assert isinstance(response.json()["error"], str)


def test_taylor_get_request_is_rejected(client, taylor_url):
    response = client.get(taylor_url)

    assert response.status_code == 405
    assert "error" in response.json()


def test_taylor_invalid_json_is_rejected(client, taylor_url):
    response = client.post(
        taylor_url,
        data="{invalid json",
        content_type="application/json",
    )

    assert response.status_code == 400
    assert "error" in response.json()