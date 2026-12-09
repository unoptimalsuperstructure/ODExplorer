const odeSelect = document.getElementById("id_ode");

const decayParameters = document.getElementById("decay-parameters");
const logisticParameters = document.getElementById("logistic-parameters");
const newtonParameters = document.getElementById("newton-parameters");

function updateParameters() {
    const selectedODE = odeSelect.value;

    decayParameters.hidden = selectedODE !== "1";
    logisticParameters.hidden = selectedODE !== "2";
    newtonParameters.hidden = selectedODE !== "3";
    
}

odeSelect.addEventListener("change", updateParameters);

// Set initial visibility when the page loads.
updateParameters();