// ÜRETİLDİ: node tools/gamedata/build-infra.cjs. Maliyet ve MW oyunun Docs dosyasından (calculated).
// ratio: örnek bir kayıtta üretim makinesi başına altyapı (lift: 2 m asansör parçası, beltM/pipeM: metre); başka fabrikaya uygulanınca estimated.
(function (g) {
  const api = {"parts":{
    "rail":{"n":"Railway","tr":"Demiryolu","cost":[["Desc_SteelPipe_C",1],["Desc_SteelPlate_C",1]],"perM":12},
    "station":{"n":"Train Station","tr":"Tren İstasyonu","cost":[["Desc_SteelPlateReinforced_C",10],["Desc_Plastic_C",50],["Desc_Cement_C",50],["Desc_Wire_C",200]],"mw":50},
    "platform":{"n":"Freight Platform","tr":"Yük Platformu","cost":[["Desc_Motor_C",5],["Desc_SteelPlateReinforced_C",10],["Desc_Plastic_C",25],["Desc_Cement_C",50],["Desc_Wire_C",100]],"mw":50},
    "platformFluid":{"n":"Fluid Freight Platform","tr":"Sıvı Yük Platformu","cost":[["Desc_Motor_C",5],["Desc_SteelPlateReinforced_C",10],["Desc_Plastic_C",25],["Desc_Cement_C",50],["Desc_Wire_C",100]],"mw":50},
    "loco":{"n":"Electric Locomotive","tr":"Elektrikli Lokomotif","cost":[["Desc_ModularFrame_C",5],["Desc_Motor_C",10],["Desc_SteelPipe_C",20],["Desc_Rubber_C",20],["Desc_Wire_C",50]],"mwRange":[25,110]},
    "wagon":{"n":"Freight Car","tr":"Yük Vagonu","cost":[["Desc_ModularFrame_C",5],["Desc_SteelPipe_C",10],["Desc_SteelPlate_C",10]]},
    "signal":{"n":"Block Signal","tr":"Blok Sinyali","cost":[["Desc_SteelPipe_C",2],["Desc_Computer_C",1]]},
    "truckStation":{"n":"Truck Station","tr":"Kamyon İstasyonu","cost":[["Desc_ModularFrame_C",15],["Desc_Rotor_C",20],["Desc_Cable_C",50]],"mw":20},
    "truck":{"n":"Truck","tr":"Kamyon","cost":[["Desc_Motor_C",15],["Desc_SteelPlateReinforced_C",20],["Desc_ModularFrame_C",20],["Desc_Rubber_C",50]]},
    "dronePort":{"n":"Drone Port","tr":"İHA İskelesi","cost":[["Desc_ModularFrameHeavy_C",20],["Desc_HighSpeedConnector_C",20],["Desc_AluminumPlate_C",50],["Desc_AluminumCasing_C",50],["Desc_ModularFrameLightweight_C",10]],"mw":100},
    "drone":{"n":"Drone","tr":"İHA","cost":[["Desc_Motor_C",4],["Desc_AluminumPlate_C",10],["Desc_ModularFrameLightweight_C",1],["Desc_CircuitBoardHighSpeed_C",2],["BP_ItemDescriptorPortableMiner_C",1]]},
    "splitter":{"n":"Conveyor Splitter","tr":"Taşıma Bandı Ayırıcı","cost":[["Desc_IronPlate_C",2],["Desc_Cable_C",2]]},
    "merger":{"n":"Conveyor Merger","tr":"Taşıma Bandı Birleştirici","cost":[["Desc_IronPlate_C",2],["Desc_IronRod_C",2]]},
    "beltPole":{"n":"Conveyor Pole","tr":"Taşıma Bandı Desteği","cost":[["Desc_IronRod_C",1],["Desc_IronPlate_C",1],["Desc_Cement_C",1]]},
    "beltPoleStack":{"n":"Stackable Conveyor Pole","tr":"İstiflenebilir Taşıma Bandı Desteği","cost":[["Desc_IronRod_C",2],["Desc_IronPlate_C",2],["Desc_Cement_C",2]]},
    "powerPole":{"n":"Power Pole Mk.1","tr":"Elektrik Direği V.1","cost":[["Desc_Wire_C",3],["Desc_IronRod_C",1],["Desc_Cement_C",1]]},
    "powerWall":{"n":"Wall Outlet Mk.1","tr":"Duvar Prizi V.1","cost":[["Desc_Wire_C",4],["Desc_IronRod_C",1]]},
    "pipeSupport":{"n":"Pipeline Support","tr":"Boru Hattı Desteği","cost":[["Desc_IronPlate_C",2],["Desc_Cement_C",2]]},
    "foundation":{"n":"Foundation (1 m)","tr":"Temel (1 m)","cost":[["Desc_Cement_C",5]]},
    "wall":{"n":"Basic Wall (4 m)","tr":"Basit Duvar (4 m)","cost":[["Desc_Cement_C",2]]},
    "window":{"n":"Single Window","tr":"Tekli Pencere","cost":[["Desc_Silica_C",2]]},
    "pillar":{"n":"Big Concrete Pillar","tr":"Büyük Beton Sütun","cost":[["Desc_Cement_C",5]]},
    "cable":{"n":"Power Line","tr":"Güç Hattı","cost":[["Desc_Cable_C",1]],"perM":25,"poleM":100,"towerM":300},
    "powerTower":{"n":"Power Tower","tr":"Enerji Kulesi","cost":[["Desc_Cement_C",10],["Desc_Wire_C",20],["Desc_SteelPlate_C",20]]},
    "pump":{"n":"Pipeline Pump Mk.2","tr":"Boru Hattı Pompası V.2","cost":[["Desc_ModularFrameHeavy_C",1],["Desc_Motor_C",2],["Desc_Plastic_C",10]],"mw":8,"headM":50},
    "lift1":{"n":"Conveyor Lift Mk.1","tr":"Taşıma Asansörü V.1","cost":[["Desc_IronPlate_C",2]]},
    "lift2":{"n":"Conveyor Lift Mk.2","tr":"Taşıma Asansörü V.2","cost":[["Desc_IronPlateReinforced_C",2]]},
    "lift3":{"n":"Conveyor Lift Mk.3","tr":"Taşıma Asansörü V.3","cost":[["Desc_SteelPlate_C",2]]},
    "lift4":{"n":"Conveyor Lift Mk.4","tr":"Taşıma Asansörü V.4","cost":[["Desc_SteelPlateReinforced_C",2]]},
    "lift5":{"n":"Conveyor Lift Mk.5","tr":"Taşıma Asansörü V.5","cost":[["Desc_AluminumPlate_C",2]]}},
  "ratio":{"beltM1":15.457,"beltM2":2.019,"beltM3":7.5,"beltM4":6.193,"beltM5":20.765,"beltPole":0.66,"beltPoleStack":0.425,"cable":2.45,"lift1":4.421,"lift2":0.313,"lift3":0.69,"lift4":0.701,"lift5":1.957,"merger":0.841,"pipeM1":2.929,"pipeM2":7.58,"pipeSupport":0.071,"powerPole":0.194,"powerWall":0.364,"splitter":1.177,"wall":8.524,"window":3.72},"sampleMachines":736};
  g.SFInfra = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
