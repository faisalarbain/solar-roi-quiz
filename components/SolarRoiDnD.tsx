import { useMemo, useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";

// --- Section Title ---
const SectionTitle: React.FC<{ title: string; subtitle?: string }> = ({
  title,
  subtitle,
}) => (
  <div className="flex flex-col items-center mb-2">
    <div className="text-sm text-[#f6f0c9]/90">{subtitle}</div>
    <h2 className="text-xl font-semibold tracking-wide text-[#f6f0c9]">
      {title}
    </h2>
  </div>
);

// --- Icons ---
const PotIcon: React.FC<{ kind: "person" | "house" | "rm" }> = ({ kind }) => {
  const iconMap = {
    person: (
      <svg viewBox="0 0 24 24" className="w-9 h-9 fill-[#f6f0c9]">
        <title>Person Icon</title>
        <circle cx="12" cy="7" r="3" />
        <path d="M4 21c0-4 3-7 8-7s8 3 8 7" />
      </svg>
    ),
    house: (
      <svg viewBox="0 0 24 24" className="w-9 h-9 fill-[#f6f0c9]">
        <title>House Icon</title>
        <path d="M12 3l9 8h-3v10h-5v-6H11v6H6V11H3z" />
      </svg>
    ),
    rm: (
      <div className="w-9 h-9 rounded-full bg-[#f6f0c9] text-[#004452] flex items-center justify-center text-lg font-bold">
        RM
      </div>
    ),
  } as const;
  return iconMap[kind];
};

// --- Drag Helpers ---
function setDragData(e: React.DragEvent, payload: any) {
  e.dataTransfer.setData("application/json", JSON.stringify(payload));
  e.dataTransfer.effectAllowed = "move";
}
function getDragData(e: React.DragEvent) {
  try {
    const raw = e.dataTransfer.getData("application/json");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// --- Parse Number-ish ---
function parseNumberish(s: string): number | null {
  if (s == null) return null;
  const cleaned = String(s)
    .replace(/RM/gi, "")
    .replace(/[\s,]/g, "")
    .replace(/[xX]/g, "*")
    .replace(/[^0-9+\-*/().]/g, "");
  if (!cleaned) return null;
  const val = Number.parseInt(cleaned, 10);
  return Number.isFinite(val) ? val : null;
}

// --- Types ---
interface Tile {
  id: string;
  label: string;
  value: number | null;
  kind: "number" | "equation" | "note";
}
interface DropAction {
  type: "drop";
  tile: Tile;
  toPot: keyof Pots;
}
type Pots = {
  sellRent: Tile[];
  expenses: Tile[];
  price: Tile[];
};

// --- Scenario ---
const SCENARIO_MD = `**Scenario**  
A family installs a solar panel system at their home. The cost of the solar panel system is RM18,000. They save RM2,400 per year on their electricity bills, and the savings are consistent every year
The system requires RM300 per15 year for maintenance.

**Other charges involved:**  
- Panel Installation: **RM2,000**  
- Wiring: **RM1,200**  
- Power Inverter: **RM1,500**  

 



Calculate the return on investment (ROI) after **15 years**`;

// --- Expected Answer ---
const EXPECT = {
  sell: 36_000,
  expenses: 23_000,
  price: 18_000,
};

// --- Tiles ---
const TILES: Tile[] = [
  { id: "t1", label: "RM18,000", value: 18000, kind: "number" },
  { id: "t2", label: "RM2,400", value: 2400, kind: "number" },
  { id: "t3", label: "RM300", value: 300, kind: "number" },
  { id: "t4", label: "15", value: 15, kind: "number" },
  { id: "t5", label: "RM2,000", value: 2000, kind: "number" },
  { id: "t6", label: "RM1,200", value: 1200, kind: "number" },
  { id: "t7", label: "RM1,500", value: 1500, kind: "number" },
  
];

// --- Generate Tiles Helper (moved outside component for reusability) ---
function generateTiles(labels: string[]): Tile[] {
  return labels.map((label, index) => ({
    id: `t${index + 1}`,
    label,
    value: parseNumberish(label), // Use existing parseNumberish for consistency
    kind: "number" as const,
  }));
}

// --- Dev sanity (optional) ---
const RUN_DEV_TESTS = false;
function __runDevTests__() {
  try {
    console.assert(parseNumberish("RM150") === 150, "parseNumberish RM150");
    console.assert(parseNumberish(" 1,200 ") === 1200, "parseNumberish 1,200");
    console.assert(
      parseNumberish("150*12") === 150,
      "parseNumberish leading only per parseInt policy"
    );
    console.assert(EXPECT.sell === 36_000, "EXPECT.sell");
    console.assert(EXPECT.expenses === 23_000, "EXPECT.expenses");
    console.assert(EXPECT.price === 18_000, "EXPECT.price");
  } catch (e) {
    console.error("Dev tests failed", e);
  }
}
if (RUN_DEV_TESTS) __runDevTests__();

// --- Main Component ---
export default function SolarRoiDnD() {
  const [toolbox, setToolbox] = useState<Tile[]>([...TILES]);
  
  const [expect, setExpect] = useState({
    sell: 36_000,
    expenses: 23_000,
    price: 22_700,
  });

  const [pots, setPots] = useState<Pots>({
    sellRent: [],
    expenses: [],
    price: [],
  });
  const [undo, setUndo] = useState<DropAction[]>([]);

  const [inputScenario, setInputScenario] = useState<string>(`A family installs a solar panel system at their home. The cost of the solar panel system is RM18,000. They save RM2,400 per year on their electricity bills, and the savings are consistent every year The system requires RM300 per 15 year for maintenance.
Other charges involved:
  Panel Installation: RM2,000
  Wiring: RM1,200
  Power Inverter: RM1,500.
Calculate the return on investment (ROI) after 15 years.`);
  const [left, setLeft] = useState<string>("");
  const [right, setRight] = useState<string>("");
  const [op, setOp] = useState<string>("+");

  const [check, setCheck] = useState<
    | null
    | {
        sell: number;
        exp: number;
        price: number;
        okSell: boolean;
        okExp: boolean;
        okPrice: boolean;
      }
  >(null);
  const [celebrate, setCelebrate] = useState(false);

  const displayOp = (o: string) => (o === "*" ? "×" : o === "/" ? "÷" : o);
  const symOp = (o: string) => (o === "x" ? "*" : o);

  const eqPreview = useMemo(
    () => `[ ${left || "_"} ${displayOp(op)} ${right || "_"} ]`,
    [left, right, op, displayOp]
  );

  // Memoised markdown so typing doesn't lag
  const scenarioMarkdown = useMemo(
    () => (
      <ReactMarkdown className="prose prose-sm max-w-none text-[#004452] prose-hr:my-8 prose-hr:block prose-hr:border-transparent prose-p:mb-6">
        {SCENARIO_MD}
      </ReactMarkdown>
    ),
    []
  );

  // --- Create Equation Tile ---
  function addEquationTile() {
    const lv = parseNumberish(left);
    const rv = parseNumberish(right);
    if (lv == null || rv == null) {
      alert("Please provide valid numbers for both brackets.");
      return;
    }
    let computed = 0;
    const realOp = symOp(op) as string;
    switch (realOp) {
      case "+":
        computed = lv + rv;
        break;
      case "-":
        computed = lv - rv;
        break;
      case "*":
        computed = lv * rv;
        break;
      case "/":
        computed = rv === 0 ? Number.NaN : lv / rv;
        break;
      default:
        computed = Number.NaN;
    }
    if (!Number.isFinite(computed)) {
      alert("Equation is invalid.");
      return;
    }
    const tile: Tile = {
      id: `eq-${Date.now()}`,
      label: `[ ${left} ${displayOp(op)} ${right} ]`,
      value: computed,
      kind: "equation",
    };
    setToolbox((prev) => [tile, ...prev]);
    setLeft("");
    setRight("");
    setOp("+");
  }

  // --- Drop Logic ---
  function onDropToPot(e: React.DragEvent, toPot: keyof Pots) {
    e.preventDefault();
    const payload = getDragData(e);
    if (!payload) return;
    const tile: Tile = payload.tile;
    setPots((prev) => ({ ...prev, [toPot]: [...prev[toPot], tile] }));
    setUndo((prev) => [{ type: "drop", tile, toPot }, ...prev]);
  }

  function allowDrop(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }

  function reverseLast() {
    const last = undo[0];
    if (!last) return;
    setUndo((p) => p.slice(1));
    setPots((prev) => {
      const arr = [...prev[last.toPot]];
      const idx = arr.map((t) => t.id).lastIndexOf(last.tile.id);
      if (idx >= 0) arr.splice(idx, 1);
      return { ...prev, [last.toPot]: arr };
    });
  }

  function sumPot(items: Tile[]) {
    return items.reduce((acc, t) => acc + (t.value ?? 0), 0);
  }

  const roi = useMemo(() => {
    const sell = sumPot(pots.sellRent);
    const exp = sumPot(pots.expenses);
    const price = sumPot(pots.price);
    if (price === 0) return null;
    return ((sell - exp) / price) * 100;
  }, [pots]);

  function checkAnswer() {
    const sell = sumPot(pots.sellRent);
    const exp = sumPot(pots.expenses);
    const price = sumPot(pots.price);
    const okSell = Math.abs(sell - expect.sell) < 0.5;
    const okExp = Math.abs(exp - expect.expenses) < 0.5;
    const okPrice = Math.abs(price - expect.price) < 0.5;
    setCheck({ sell, exp, price, okSell, okExp, okPrice });
    if (okSell && okExp && okPrice) setCelebrate(true);
  }
  
  async function submitScenario() {
    const apiKey = process.env.NEXT_PUBLIC_GROQ_API_KEY;
    if (!apiKey) {
      alert("API key not configured. Please add NEXT_PUBLIC_GROQ_API_KEY to your .env.local file.");
      return;
    }
    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile", // Correct Groq model
          messages: [
            {
              role: "user",
              content: `${inputScenario}. If this has anything to do with calculating return on investment, proceed with solving the question. Format the answer as follows: Total Savings, followed by Total Cost, followed by ROI. I don't need to see the calculations. Otherwise, respond with ONLY 'No'.`,
            },
          ],
        }),
      });
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error("Invalid API response");

      if (content === "No") {
        setInputScenario("Invalid question!");
        return;
      }

      // Process text
      const text = inputScenario.replace(/\r?\n/g, " ");
      const regex = /([A-Z][^.]*\.)\s*$/g;
      const calculatelessText = text.replace(regex, "").trim();
      const regex2 = /RM\d+(?:,\d{3})*|\d+(?:,\d{3})*/g;
      const matches = calculatelessText.match(regex2);
      if (!matches) throw new Error("No values found in scenario");
      setToolbox(generateTiles(matches));

      // Update expected values
      const regex3 = /RM[\d,]+/g;
      const valuedMatches = content.match(regex3);
      if (valuedMatches && valuedMatches.length >= 2) {
        const parseRM = (s: string) => Number(s.replace(/RM|,/g, ""));
        setExpect((prev) => ({
          ...prev,
          sell: parseRM(valuedMatches[0]),
          expenses: parseRM(valuedMatches[1]),
          price: parseRM(valuedMatches[1]), // Assuming price is same as expenses for this scenario
        }));
      } else {
        throw new Error("Failed to parse expected values from response");
      }
    } catch (error) {
      console.error("Error in submitScenario:", error);
      alert("Failed to process scenario. Please check your input and try again.");
    }
  }
  


  useEffect(() => {
    if (!celebrate) return;
    let stopped = false;
    (async () => {
      try {
        const mod = await import("canvas-confetti");
        // biome-ignore lint/suspicious/noExplicitAny: <explanation>
        const conf = (mod as any).default || (mod as any);
        const end = Date.now() + 2200;
        const blast = () => {
          conf({
            particleCount: 120,
            spread: 70,
            startVelocity: 45,
            origin: { y: 0.6 },
          });
          if (Date.now() < end && !stopped) requestAnimationFrame(blast);
        };
        blast();
      } catch {}
    })();
    const t = setTimeout(() => setCelebrate(false), 2400);
    return () => {
      stopped = true;
      clearTimeout(t);
    };
  }, [celebrate]);

  function makeTileView(tile: Tile) {
    return (
      <div
        key={tile.id}
        draggable
        onDragStart={(e) => setDragData(e, { kind: "tile", tile })}
        className="px-4 py-2 bg-[#d9efef] rounded-full shadow-sm text-sm font-medium cursor-grab active:cursor-grabbing select-none border border-[#004452]/40 text-[#004452]"
        title={tile.label}
      >
        {tile.label}
      </div>
    );
  }

  function BracketSlot({
    value,
    onChange,
    slotId,
  }: {
    value: string;
    onChange: (v: string) => void;
    slotId: string;
  }) {
    return (
      <div
        onDrop={(e) => {
          e.preventDefault();
          const payload = getDragData(e);
          if (payload?.tile) onChange(payload.tile.label);
        }}
        onDragOver={allowDrop}
        className="min-w-[120px] h-12 bg-[#d9efef] border-2 border-[#004452]/40 rounded-lg flex items-center justify-center px-2"
        aria-label={`bracket-${slotId}`}
      >
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="type or drop here"
          className="w-full text-center bg-transparent outline-none text-[#004452]"
        />
      </div>
    );
  }

  function Pot({
    title,
    subtitle,
    kind,
    potKey,
  }: {
    title: string;
    subtitle: string;
    kind: "person" | "house" | "rm";
    potKey: keyof Pots;
  }) {
    const items = pots[potKey];
    const total = sumPot(items);
    return (
      <div className="flex flex-col items-center">
        <SectionTitle title={title} subtitle={subtitle} />
        <div className="flex items-center gap-3 mb-6">
          <PotIcon kind={kind} />
          <div className="text-3xl font-bold text-[#f3edc4]">
            {potKey === "price" ? "/" : potKey === "expenses" ? "-" : null}
          </div>
        </div>
        <div
          onDrop={(e) => onDropToPot(e, potKey)}
          onDragOver={allowDrop}
          className="relative w-full h-80 bg-[#f3edc4] rounded-3xl shadow-lg border border-[#004452]/30 flex flex-col p-4"
        >
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-48 h-6 bg-[#004452] rounded-full" />
          <div className="mt-4 flex-1 overflow-auto space-y-3">
            {items.length === 0 ? (
              <div className="text-center text-[#004452]/60 text-sm">
                Drop here
              </div>
            ) : (
              items.map((t) => (
                <div
                  key={t.id}
                  className="px-3 py-2 bg-[#d9efef] rounded-full border border-[#004452]/30 text-sm w-[88%] mx-auto text-[#004452]"
                >
                  {t.label}
                </div>
              ))
            )}
          </div>
          <div className="mt-2 text-center text-xs text-[#004452] font-medium">
            Total: {Number.isFinite(total) ? `RM${total.toLocaleString()}` : "-"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-gradient-to-b from-[#003b3b] via-[#004b4b] to-[#003b3b] text-[#003b3b] p-4 md:p-8 relative">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#f6f0c9]">
              Pelaburan, Investment: Shoplot Investment - ROI Quiz
            </h1>
            <p className="text-sm md:text-base text-[#f6f0c9]/80">
              Return On Investment (ROI) = (Jumlah Pulangan - Semua
              Perbelanjaan) / Nilai Pelaburan Awal x 100
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="px-3 py-2 rounded-full bg-[#004452] text-[#f3edc4] border border-[#004452] shadow-sm hover:bg-[#00353e]"
              onClick={reverseLast}
            >
              Undo
            </button>
            <button
              type="button"
              className="px-3 py-2 rounded-full bg-[#004452] text-[#f3edc4] border border-[#004452] shadow-sm hover:bg-[#00353e]"
              onClick={() => {
                setPots({ sellRent: [], expenses: [], price: [] });
                setUndo([]);
                setToolbox((prev) => prev.filter((t) => t.kind !== "equation"));
                setCelebrate(false);
                setCheck(null);
              }}
            >
              Reset pots
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <Pot title="Sell/Rent" subtitle="Pulangan" kind="person" potKey="sellRent" />
          <Pot title="Expenses / Fees" subtitle="Perbelanjaan" kind="house" potKey="expenses" />
          <Pot title="Price / Initial Investment" subtitle="Harga Aset" kind="rm" potKey="price" />
        </div>

        {/* Equation maker card */}
        <div className="bg-[#f3edc4] rounded-2xl shadow p-4 md:p-6 mb-8 text-[#004452]">
          <h3 className="text-lg font-semibold mb-1">Equation Maker</h3>
          <p className="text-sm text-[#004452]/80 mb-4">
            Type or drag tiles into the brackets, choose an arithmetic
            (default '+'), then create an equation tile you can drag into any
            pot.
          </p>
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <BracketSlot value={left} onChange={setLeft} slotId="left" />
            <select
              value={op}
              onChange={(e) => setOp(e.target.value)}
              className="h-12 w-24 border-2 border-[#004452]/40 bg-[#f6f0c9] rounded-lg text-lg text-center text-[#004452]"
              aria-label="arithmetic-selector"
            >
              <option value="+">+</option>
              <option value="-">-</option>
              <option value="*">×</option>
              <option value="/">÷</option>
            </select>
            <BracketSlot value={right} onChange={setRight} slotId="right" />
            <button
              type="button"
              className="px-4 py-2 rounded-full bg-[#004452] text-[#f3edc4] border border-[#004452] font-semibold hover:bg-[#00353e]"
              onClick={addEquationTile}
            >
              Create Equation
            </button>
          </div>
          <div className="mt-2 text-sm text-[#004452]">
            Preview: {eqPreview}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 items-start">
          <div className="md:col-span-2 bg-[#f3edc4] rounded-2xl shadow p-4 text-[#004452]">
      {/* Scenario input */}
      <h4 className="font-semibold mb-3">Scenario:</h4>
      <textarea
        value={inputScenario}
        onChange={(e) => setInputScenario(e.target.value)}
        placeholder="Enter scenario here"
        className="w-full bg-[#d9efef] rounded outline-none text-[#004452] md:col-span-2"
        style={{
          height: "220px",
          borderRadius: "5px"
        }}
      />
      <button
              type="button"
              className="mt-2 px-3 py-2 rounded-full bg-[#004452] text-white shadow hover:bg-[#004476]"
              onClick={submitScenario}
            >
              Generate!
            </button>
            <h4 className="font-semibold mb-3 mt-10">Tiles (drag me)</h4>
            <div className="flex flex-wrap gap-2">{toolbox.map(makeTileView)}</div>
          </div>

          <div className="bg-[#f3edc4] rounded-2xl shadow p-4 text-[#004452]">
            <h4 className="font-semibold mb-2">Calculate ROI</h4>
            <p className="text-sm text-[#004452]/80 mb-2">
              ROI = (Sum Sell/Rent - Sum Expenses) / Sum Price × 100
            </p>
            <div className="text-2xl font-bold mb-3">
              {roi == null ? "Add values to all pots" : `${roi.toFixed(2)}%`}
            </div>
            <button
              type="button"
              className="px-3 py-2 rounded-full bg-[#004452] text-[#f3edc4] border border-[#004452] shadow-sm hover:bg-[#00353e] w-full"
              onClick={checkAnswer}
            >
              Check answer
            </button>
            <button
              type="button"
              className="mt-2 px-3 py-2 rounded-full bg-green-600 text-white shadow hover:bg-green-700 w-full"
              onClick={() => setCelebrate(true)}
            >
              Test Confetti
            </button>
            {check && (
              <div className="mt-3 text-sm">
                <div>
                  Sell/Rent: {" "}
                  {check.okSell
                    ? "OK"
                    : `Expected RM${expect.sell.toLocaleString()}`} {" "}
                  (you: RM{check.sell.toLocaleString()})
                </div>
                <div>
                  Expenses: {" "}
                  {check.okExp
                    ? "OK"
                    : `Expected RM${expect.expenses.toLocaleString()}`} {" "}
                  (you: RM{check.exp.toLocaleString()})
                </div>
                <div>
                  Price/Initial: {" "}
                  {check.okPrice
                    ? "OK"
                    : `Expected RM${expect.price.toLocaleString()}`} {" "}
                  (you: RM{check.price.toLocaleString()})
                </div>
                <div className="mt-1 font-semibold">
                  {check.okSell && check.okExp && check.okPrice
                    ? "All correct!"
                    : "Not quite yet."}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* dark teal footer bar */}
        <div className="mt-8 bg-[#004452] text-[#f6f0c9] rounded-2xl p-4 text-sm leading-6">
          <strong>How to play:</strong>
          <ul className="list-disc ml-6 mt-1 space-y-1">
            <li>
              Build expressions inside the bracket box. You can type numbers
              (e.g. RM150, 15, or 150 × 12) or drop tiles.
            </li>
            <li>
              Click <em>Create Equation</em> to make a cream equation tile.
            </li>
            <li>
              Drag any cream tile or equation into the correct pot. Pots start
              empty on purpose (no pre-filled tiles).
            </li>
            <li>
              Made a mistake? Use <em>Undo</em> to remove the last drop.
            </li>
            <li>
              When all three pots have numbers, the live ROI value updates on
              the right.
            </li>
          </ul>
        </div>
      </div>

      {celebrate && (
        <div className="fixed inset-0 z-[99999999] pointer-events-none flex items-center justify-center">
          <div className="absolute inset-0 bg-black/10 z-[50]" />
          <div className="relative z-[100] px-6 py-4 rounded-2xl bg-green-600 text-white text-center shadow-2xl text-2xl md:text-4xl font-extrabold tracking-wide">
            <span className="font-rebellion">GOOD JOB! YOU GOT IT RIGHT</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Removed duplicate default export to ensure only one default export exists.
// The main SolarRoiDnD component above is now the sole default export.
