# Servidor próprio

Django 5.2 e PostgreSQL, com as mesmas telas. **Não está em uso:** o CoordenaHub publicado usa o Firebase. Precisa do Docker (no Windows, Docker Desktop).

1. Copie `.env.example` para `.env` e preencha `SECRET_KEY` e `POSTGRES_PASSWORD`.
2. Suba e crie os acessos. Cada senha provisória aparece uma única vez e é trocada no primeiro acesso.

```
docker compose up -d --build
docker compose exec web python manage.py criar_acesso alexsand Alexsand --papel ADMIN
docker compose exec web python manage.py criar_acesso aline Aline
docker compose exec web python manage.py criar_acesso matheus Matheus
docker compose exec web python manage.py criar_acesso messias Messias
```

3. Abra http://localhost:8000. O administrador escolhe entre carregar os professores e turmas iniciais ou importar, em Arquivos, o backup feito no GitHub Pages.

Repetir `criar_acesso` gera uma senha nova. O papel `LEITURA` só consulta.

Backup do banco (no PowerShell, rode dentro de `cmd /c "..."`):

```
docker compose exec -T banco pg_dump -U coordenahub -Fc coordenahub > backup.dump
```

Para desenvolver sem Docker: PostgreSQL local, `DEBUG=1` no `.env`, `pip install -r servidor/requirements.txt`, `npm run build:servidor` e, em `servidor/`, `python manage.py migrate` e `python manage.py runserver`. Testes: `python manage.py test testes`.

Fora do seu computador, use sempre HTTPS.
