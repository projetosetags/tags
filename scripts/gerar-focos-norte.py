#!/usr/bin/env python3
"""Resume CSVs oficiais do INPE sem misturar satélites nem datas UTC."""
import argparse
import csv
import datetime as dt
import hashlib
import json
from pathlib import Path

UFS = {"12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO", "11": "RO"}
SATS = {"AQUA_M-T": "REF", "NOAA-21": "NOAA21"}

def gerar(arquivos, inicio, fim):
    if inicio > fim:
        raise ValueError("Intervalo invertido")
    datas = [(inicio + dt.timedelta(days=i)).isoformat() for i in range((fim-inicio).days+1)]
    dias = set(datas)
    brasil = {s: {} for s in SATS.values()}
    norte = {s: {} for s in SATS.values()}
    fontes = []
    datasVistas = set()
    for origem in arquivos:
        vistas = set()
        with origem.open(encoding="utf-8-sig", newline="") as f:
            reader = csv.DictReader(f)
            campos = {"id", "data_hora_gmt", "satelite", "estado_id", "pais"}
            if not campos <= set(reader.fieldnames or []):
                raise ValueError(f"Formato INPE não reconhecido: {origem.name}")
            for row in reader:
                if None in row or any(row[c] is None for c in campos):
                    raise ValueError(f"Linha CSV incompleta: {origem.name}, {reader.line_num}")
                dia = row["data_hora_gmt"][:10]
                if dia not in dias:
                    continue
                vistas.add(dia)
                sat = SATS.get(row["satelite"].strip())
                if sat is None or row["pais"].strip().casefold() != "brasil":
                    continue
                brasil[sat][dia] = brasil[sat].get(dia, 0) + 1
                uf = UFS.get(row["estado_id"].strip())
                if uf is not None:
                    cont = norte[sat].setdefault(dia, dict.fromkeys(UFS.values(), 0))
                    cont[uf] += 1
        if vistas & datasVistas:
            raise ValueError(f"Há datas duplicadas entre arquivos: {sorted(vistas & datasVistas)}")
        datasVistas.update(vistas)
        with origem.open("rb") as f:
            fontes.append({"arquivo": origem.name, "sha256": hashlib.file_digest(f, "sha256").hexdigest()})
    return {"inicio": datas[0], "fim": datas[-1], "utc": True, "ufs": list(UFS.values()),
            "series": {s: {d: [norte[s].get(d,{}).get(uf,0) for uf in UFS.values()]
                           if d in brasil[s] else None for d in datas} for s in SATS.values()},
            "fontes": fontes}

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--inicio", type=dt.date.fromisoformat, required=True)
    p.add_argument("--fim", type=dt.date.fromisoformat, required=True,
                   help="Último dia UTC completo, confirmado antes da execução.")
    p.add_argument("--saida", type=Path, required=True)
    p.add_argument("arquivos", type=Path, nargs="+")
    a = p.parse_args()
    dados = gerar(a.arquivos, a.inicio, a.fim)
    a.saida.write_text("/* INPE · totais por dia UTC e UF · " + dados["inicio"] + " a " + dados["fim"] +
                      " */\nwindow.QUEIMADAS_NORTE_INPE = " + json.dumps(dados,ensure_ascii=False,separators=(",",":")) + ";\n",
                      encoding="utf-8")
