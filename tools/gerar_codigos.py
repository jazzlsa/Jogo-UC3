"""Gera códigos de participante para o modo pesquisa do jogo.

Cada código tem o prefixo da fase e 6 caracteres aleatórios, sem os que se
confundem na digitação (0/O, 1/I/L): ex. PIL-7KQ4M2. São quase 900 milhões
de combinações por prefixo, então não dá pra "adivinhar" um código válido.

Saídas (na pasta --saida, fora do repositório):
  - codigos-<fase>.csv: planilha-chave, com uma coluna em branco pro nome do
    participante. Fica SÓ com o pesquisador; nunca vai pro servidor nem pro git.
  - codigos-<fase>.sql: carrega os códigos (só os códigos) no banco D1:
      cd app
      npx wrangler d1 execute uc3-pesquisa --remote --file=<caminho>/codigos-<fase>.sql

Uso:
  python gerar_codigos.py --fase PIL --quantidade 20 --saida "C:/.../Jogo UC3"
"""
import argparse
import csv
import secrets
from datetime import datetime, timezone
from pathlib import Path

ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"


def gerar(prefixo: str, quantidade: int) -> list[str]:
    codigos: set[str] = set()
    while len(codigos) < quantidade:
        codigos.add(f"{prefixo}-" + "".join(secrets.choice(ALFABETO) for _ in range(6)))
    return sorted(codigos)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--fase", required=True, help="prefixo da fase, ex.: PIL (piloto) ou T27 (turma de 2027)")
    ap.add_argument("--quantidade", type=int, required=True)
    ap.add_argument("--saida", required=True, help="pasta de saída (fora do repositório)")
    args = ap.parse_args()

    fase = args.fase.upper()
    if not fase.isalnum() or len(fase) > 8:
        ap.error("--fase deve ter até 8 letras/números")
    saida = Path(args.saida)
    saida.mkdir(parents=True, exist_ok=True)
    csv_path = saida / f"codigos-{fase}.csv"
    sql_path = saida / f"codigos-{fase}.sql"
    if csv_path.exists():
        ap.error(f"{csv_path} já existe: não sobrescrevo a planilha-chave. Use outro --fase ou outra pasta.")

    codigos = gerar(fase, args.quantidade)
    agora = datetime.now(timezone.utc).isoformat(timespec="seconds")

    with csv_path.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["codigo", "fase", "nome_participante", "entregue_em", "observacoes"])
        for c in codigos:
            w.writerow([c, fase, "", "", ""])

    with sql_path.open("w", encoding="utf-8") as f:
        for c in codigos:
            f.write(f"INSERT OR IGNORE INTO codigos (codigo, fase, criado_em) VALUES ('{c}', '{fase}', '{agora}');\n")

    print(f"{len(codigos)} códigos gerados")
    print(f"  planilha-chave (só com o pesquisador): {csv_path}")
    print(f"  carga no servidor: {sql_path}")


if __name__ == "__main__":
    main()
