const gridSize = 8;

const units = {
  tent: {
    id: "tent",
    name: "Tent",
    icon: "⛺",
    color: "#f1b654",
    cost: 20,
    capacity: 2,
    baseIncome: 12,
    hype: 5,
    description: "A cheerful budget classic for campers who think dew is a personality trait.",
    shape: [
      [0, 0]
    ]
  },
  tinyHouse: {
    id: "tinyHouse",
    name: "Tiny House",
    icon: "🏡",
    color: "#d7744e",
    cost: 60,
    capacity: 4,
    baseIncome: 28,
    hype: 12,
    description: "Instagram bait with walls, windows, and just enough luxury to call roughing it intentional.",
    shape: [
      [0, 0],
      [1, 0]
    ]
  },
  mobileHome: {
    id: "mobileHome",
    name: "Mobile Home",
    icon: "🚐",
    color: "#3b8b86",
    cost: 95,
    capacity: 6,
    baseIncome: 42,
    hype: 18,
    description: "The premium rolling resort for guests who want wilderness, but with superior cup holders.",
    shape: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ]
  }
};

const state = {
  cash: 180,
  guests: 0,
  hype: 12,
  day: 1,
  occupancyRate: 0,
  capacity: 0,
  dailyIncome: 0,
  diversityBonus: 0,
  selectedUnitId: "tent",
  rotation: 0,
  hoveredCell: null,
  placedUnits: []
};

const gridElement = document.getElementById("grid");
const buildButtonsElement = document.getElementById("buildButtons");
const rotateButton = document.getElementById("rotateButton");
const nextDayButton = document.getElementById("nextDayButton");

const displays = {
  cash: document.getElementById("cashDisplay"),
  guests: document.getElementById("guestDisplay"),
  hype: document.getElementById("hypeDisplay"),
  day: document.getElementById("dayDisplay"),
  income: document.getElementById("incomeDisplay"),
  occupancy: document.getElementById("occupancyDisplay"),
  capacity: document.getElementById("capacityDisplay"),
  diversity: document.getElementById("diversityDisplay"),
  message: document.getElementById("messageDisplay"),
  selectedName: document.getElementById("selectedName"),
  selectedDescription: document.getElementById("selectedDescription")
};

function rotateShape(shape, rotation) {
  let rotated = shape.map(([x, y]) => [x, y]);

  for (let step = 0; step < rotation; step += 1) {
    rotated = rotated.map(([x, y]) => [-y, x]);
  }

  const minX = Math.min(...rotated.map(([x]) => x));
  const minY = Math.min(...rotated.map(([, y]) => y));

  return rotated.map(([x, y]) => [x - minX, y - minY]);
}

function selectedUnit() {
  return units[state.selectedUnitId];
}

function getFootprint(originX, originY) {
  const shape = rotateShape(selectedUnit().shape, state.rotation);
  return shape.map(([dx, dy]) => ({
    x: originX + dx,
    y: originY + dy
  }));
}

function cellKey(x, y) {
  return `${x},${y}`;
}

function occupiedCells() {
  const filled = new Set();

  state.placedUnits.forEach((unit) => {
    unit.cells.forEach(({ x, y }) => filled.add(cellKey(x, y)));
  });

  return filled;
}

function placementStatus(originX, originY) {
  const footprint = getFootprint(originX, originY);
  const filled = occupiedCells();

  if (selectedUnit().cost > state.cash) {
    return { valid: false, reason: "Not enough cash for that pitch-perfect upgrade.", footprint };
  }

  for (const cell of footprint) {
    if (cell.x < 0 || cell.x >= gridSize || cell.y < 0 || cell.y >= gridSize) {
      return { valid: false, reason: "That piece sticks out beyond the campsite fence.", footprint };
    }

    if (filled.has(cellKey(cell.x, cell.y))) {
      return { valid: false, reason: "That plot is already taken by another glorious accommodation.", footprint };
    }
  }

  return { valid: true, reason: "", footprint };
}

function calculateStats() {
  const typeSet = new Set(state.placedUnits.map((unit) => unit.id));
  const diversityBonus = typeSet.size * 5;
  const totalCapacity = state.placedUnits.reduce((sum, unit) => sum + unit.capacity, 0);
  const totalBaseIncome = state.placedUnits.reduce((sum, unit) => sum + unit.baseIncome, 0);
  const totalHype = state.placedUnits.reduce((sum, unit) => sum + unit.hype, 0);
  const occupancyRate = totalCapacity === 0
    ? 0
    : Math.min(96, 42 + diversityBonus + Math.floor(totalHype / 7));
  const guests = Math.round(totalCapacity * occupancyRate / 100);
  const dailyIncome = Math.round(totalBaseIncome * occupancyRate / 100);

  state.diversityBonus = diversityBonus;
  state.capacity = totalCapacity;
  state.occupancyRate = occupancyRate;
  state.guests = guests;
  state.dailyIncome = dailyIncome;
  state.hype = 12 + totalHype + diversityBonus + Math.floor(state.day / 2);
}

function randomMessage() {
  const messages = [
    "A travel creator called your mobile home row a 'micro-neighborhood with vibes.'",
    "Guests are posting sunset reels from the tent district. Marketing insists this is huge.",
    "A tiny house guest described the stay as 'rustic, but on purpose.'",
    "A family booked three nights because the site felt like SimCity for outdoorsy people.",
    "Someone asked if your campsite had surge pricing. You took that as a compliment."
  ];

  return messages[Math.floor(Math.random() * messages.length)];
}

function updateDisplays() {
  calculateStats();

  displays.cash.textContent = `€${state.cash}`;
  displays.guests.textContent = state.guests;
  displays.hype.textContent = state.hype;
  displays.day.textContent = state.day;
  displays.income.textContent = `€${state.dailyIncome}`;
  displays.occupancy.textContent = `${state.occupancyRate}%`;
  displays.capacity.textContent = state.capacity;
  displays.diversity.textContent = `+${state.diversityBonus}`;
  displays.selectedName.textContent = selectedUnit().name;
  displays.selectedDescription.textContent = selectedUnit().description;

  nextDayButton.textContent = state.day > 11 ? "Chase More Hype" : "Next Day";

  document.querySelectorAll(".build-button").forEach((button) => {
    const active = button.dataset.unitId === state.selectedUnitId;
    button.classList.toggle("active", active);
  });
}

function renderGrid() {
  const previewCells = state.hoveredCell
    ? placementStatus(state.hoveredCell.x, state.hoveredCell.y)
    : null;
  const previewSet = new Set(
    previewCells ? previewCells.footprint.map(({ x, y }) => cellKey(x, y)) : []
  );
  const hotspots = new Set();

  state.placedUnits.forEach((unit) => {
    unit.cells.forEach(({ x, y }) => {
      const neighbors = [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1]
      ];

      neighbors.forEach(([nx, ny]) => {
        if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize && !unit.lookup.has(cellKey(nx, ny))) {
          hotspots.add(cellKey(nx, ny));
        }
      });
    });
  });

  gridElement.innerHTML = "";

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cell";
      cell.dataset.x = x;
      cell.dataset.y = y;
      cell.setAttribute("aria-label", `Plot ${x + 1}, ${y + 1}`);

      const placement = state.placedUnits.find((unit) => unit.lookup.has(cellKey(x, y)));

      if (placement) {
        cell.classList.add("occupied");
        cell.style.background = placement.color;

        const sprite = document.createElement("span");
        sprite.className = "sprite";
        sprite.textContent = placement.icon;
        cell.appendChild(sprite);

        const badge = document.createElement("span");
        badge.className = "badge";
        cell.appendChild(badge);
      } else if (previewSet.has(cellKey(x, y))) {
        cell.classList.add(previewCells.valid ? "preview-valid" : "preview-invalid");
      }

      if (!placement && hotspots.has(cellKey(x, y))) {
        cell.classList.add("hotspot");
      }

      gridElement.appendChild(cell);
    }
  }
}

function renderBuildButtons() {
  buildButtonsElement.innerHTML = "";

  Object.values(units).forEach((unit) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "build-button";
    button.dataset.unitId = unit.id;

    button.innerHTML = `
      <span class="build-icon" style="background:${unit.color};">${unit.icon}</span>
      <span class="build-copy">
        <strong>${unit.name}</strong>
        <span>${unit.capacity} guests · ${unit.baseIncome}€/day · ${unit.shape.length} tiles</span>
      </span>
      <span class="build-price">€${unit.cost}</span>
    `;

    button.addEventListener("click", () => {
      state.selectedUnitId = unit.id;
      state.rotation = 0;
      setMessage(unit.description);
      updateDisplays();
      renderGrid();
    });

    buildButtonsElement.appendChild(button);
  });
}

function setMessage(message) {
  displays.message.textContent = message;
}

function placeUnit(x, y) {
  const status = placementStatus(x, y);

  if (!status.valid) {
    setMessage(status.reason);
    renderGrid();
    return;
  }

  const unit = selectedUnit();
  const lookup = new Set(status.footprint.map(({ x: cellX, y: cellY }) => cellKey(cellX, cellY)));

  state.cash -= unit.cost;
  state.placedUnits.push({
    id: unit.id,
    name: unit.name,
    icon: unit.icon,
    color: unit.color,
    capacity: unit.capacity,
    baseIncome: unit.baseIncome,
    hype: unit.hype,
    cells: status.footprint,
    lookup
  });

  setMessage(`${unit.name} placed. Guests are already calling it "elevated camping."`);
  updateDisplays();
  renderGrid();
}

function advanceDay() {
  calculateStats();

  if (state.capacity === 0) {
    setMessage("Your campsite is still just ambition and grass. Place at least one unit first.");
    return;
  }

  const upkeep = Math.max(4, Math.round(state.placedUnits.length * 3));
  const net = state.dailyIncome - upkeep;
  state.cash += net;
  state.day += 1;

  if (net < 0) {
    setMessage(`The site lost €${Math.abs(net)} after upkeep. Turns out vibes still require maintenance.`);
  } else {
    setMessage(`${randomMessage()} Net result for the day: +€${net}.`);
  }

  updateDisplays();
  renderGrid();
}

rotateButton.addEventListener("click", () => {
  state.rotation = (state.rotation + 1) % 4;
  setMessage(`Rotated ${selectedUnit().name}. Campsite geometry has never looked sharper.`);
  renderGrid();
});

gridElement.addEventListener("mousemove", (event) => {
  const cell = event.target.closest(".cell");

  if (!cell) {
    return;
  }

  const x = Number(cell.dataset.x);
  const y = Number(cell.dataset.y);

  if (state.hoveredCell?.x === x && state.hoveredCell?.y === y) {
    return;
  }

  state.hoveredCell = { x, y };
  renderGrid();
});

gridElement.addEventListener("mouseleave", () => {
  if (!state.hoveredCell) {
    return;
  }

  state.hoveredCell = null;
  renderGrid();
});

gridElement.addEventListener("click", (event) => {
  const cell = event.target.closest(".cell");

  if (!cell) {
    return;
  }

  placeUnit(Number(cell.dataset.x), Number(cell.dataset.y));
});

nextDayButton.addEventListener("click", advanceDay);

renderBuildButtons();
updateDisplays();
renderGrid();
