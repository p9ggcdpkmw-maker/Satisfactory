// Space Elevator faz maliyetleri (x1 çarpan). Kaynak: Satisfactory wiki "Project Assembly phases" tablosu (kullanıcı ekran görüntüsü).
// status: manual. Faz 4 oyun içi ekranla birebir uyuştu (kullanıcı, 1.2.5.3); faz 5'in wiki değerini kullanıcı doğru kabul etti (24 Aralık 2026, oyun ekranıyla karşılaştırılmadı); faz 1-3 oyunda karşılaştırılmadı.
// Maliyetler oyunun Docs.json / kayıt dosyasında YOK (GP_Project_Assembly_Phase_N oyun dosyasında).
// Oyuncu ayarındaki "Space Elevator Deliverable Cost Multiplier" bu değerlerle çarpılır.
(function (g) {
  const PART = {
    Desc_SpaceElevatorPart_1_C: 'Smart Plating', Desc_SpaceElevatorPart_2_C: 'Versatile Framework',
    Desc_SpaceElevatorPart_3_C: 'Automated Wiring', Desc_SpaceElevatorPart_4_C: 'Modular Engine',
    Desc_SpaceElevatorPart_5_C: 'Adaptive Control Unit', Desc_SpaceElevatorPart_6_C: 'Magnetic Field Generator',
    Desc_SpaceElevatorPart_7_C: 'Assembly Director System', Desc_SpaceElevatorPart_8_C: 'Thermal Propulsion Rocket',
    Desc_SpaceElevatorPart_9_C: 'Nuclear Pasta', Desc_SpaceElevatorPart_10_C: 'Biochemical Sculptor',
    Desc_SpaceElevatorPart_11_C: 'Ballistic Warp Drive', Desc_SpaceElevatorPart_12_C: 'AI Expansion Server',
  };
  const P = n => `Desc_SpaceElevatorPart_${n}_C`;
  const PHASES = [
    { phase: 1, name: 'Distribution Platform', unlocks: 'Tier 3, 4', cost: { [P(1)]: 50 } },
    { phase: 2, name: 'Construction Dock', unlocks: 'Tier 5, 6', cost: { [P(1)]: 1000, [P(2)]: 1000, [P(3)]: 100 } },
    { phase: 3, name: 'Main Body', unlocks: 'Tier 7, 8', cost: { [P(2)]: 2500, [P(4)]: 500, [P(5)]: 100 } },
    { phase: 4, name: 'Propulsion', unlocks: 'Tier 9', cost: { [P(7)]: 500, [P(6)]: 500, [P(8)]: 250, [P(9)]: 100 }, inGameChecked: true },
    { phase: 5, name: 'Assembly', unlocks: 'Project Assembly launch', cost: { [P(9)]: 1000, [P(10)]: 1000, [P(12)]: 256, [P(11)]: 200 } },
  ];
  const api = { status: 'manual', PART, PHASES, cost: (phase, mult = 1) => Object.fromEntries(Object.entries(PHASES[phase - 1].cost).map(([k, v]) => [k, v * mult])) };
  g.SFSpaceElevator = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
