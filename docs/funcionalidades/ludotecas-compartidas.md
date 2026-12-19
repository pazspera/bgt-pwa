# Ludotecas compartidas

**Estado:** diseño validado el 2026-12-19, sin implementar.

## El caso

- Marea y Zeus viven juntos y comparten una ludoteca, **Casa**. Juegan al Catan y Marea carga la partida: a Zeus también
  le aparece, porque está en la ludoteca que comparten.
- Zeus juega al Catan con nico105 en un bar. nico105 carga la partida en la ludoteca **Bar**.
- Zeus tiene que ver las dos partidas y, más adelante, poder filtrarlas por ludoteca.

## ¿El diseño de la base lo permite?

**Sí, sin tablas nuevas.** La app y la API todavía no: cada usuario ve solo lo que cargó.

```
app_user ──< user_collection >── collection ──< game >── boardgame
             owner/write/read        │            └──< game_player >── player ──> app_user
                                     └──< collection_boardgame >── boardgame     (user_id, opcional)
```

- `user_collection` ya dice quién participa de cada ludoteca y con qué permiso.
- `game.collection_id` es obligatorio: toda partida es de una ludoteca, y de ahí sale el filtro.
- `player.user_id` ya dice qué cuenta de BGT jugó, aunque cada persona tenga su propio "Zeus" en su lista de jugadores.

### Qué partidas ve cada uno

Las que cargó, **o** las de sus ludotecas, **o** las que jugó:

```sql
SELECT g.* FROM game g
WHERE g.deleted_at IS NULL AND (
     g.created_by = :yo
  OR EXISTS (SELECT 1 FROM user_collection uc
             WHERE uc.collection_id = g.collection_id AND uc.user_id = :yo)
  OR EXISTS (SELECT 1 FROM game_player gp JOIN player p ON p.id = gp.player_id
             WHERE gp.game_id = g.id AND p.user_id = :yo))
-- filtro por ludoteca: AND g.collection_id = :ludoteca
```

La tercera condición es la del bar: Zeus ve la partida que jugó sin ser parte de la ludoteca del bar, siempre que nico105
lo haya vinculado a su cuenta en Jugadores.

Probado en una base creada con `03_DDL_estructura_esquema.sql`, con dos partidas en Bar (una sin Zeus) y una en Casa:

| Usuario | Participa de | Hoy ve | Con la regla ve |
|---|---|---|---|
| marea | Casa (owner) | la de Casa | la de Casa |
| zeus | Casa (write) | nada | la de Casa y la que jugó en Bar |
| nico105 | Bar (owner) | las dos de Bar | las dos de Bar |
| clienta | Bar (read) | nada | las dos de Bar, aunque no jugó |
| ajena | ninguna | nada | nada |

## Qué falta

| # | Dónde | Qué |
|---|---|---|
| 1 | API | Partidas y ludotecas filtran por `created_by`. Pasar a la regla de arriba, también al contar para paginar. |
| 2 | API | **Al crear una partida no se controla la ludoteca**: se acepta el id de una ajena. Hoy no se nota porque solo la ve quien la cargó; al compartir, cualquiera podría meter partidas en otra ludoteca. Exigir `owner` o `write`. La función `validate_collection_owner` existe en la base, pero ningún trigger la usa. |
| 3 | Base | `is_primary` está en `collection`, así que la principal es de quien la creó: Zeus no puede tener Casa como principal. Pasarlo a `user_collection`. |
| 4 | API | Compartir una ludoteca: invitar, cambiar el permiso, salir. Si la invitación se tiene que aceptar, `user_collection` necesita un estado. |
| 5 | App | Elegir la ludoteca al ver juegos y al cargar una partida. Hoy se usa siempre la principal. |
| 6 | App | Mostrar la ludoteca y quién cargó cada partida, y el filtro por ludoteca. |

## Decisiones pendientes

1. **¿Quién edita o borra una partida compartida?** Propuesta: quien la cargó y el `owner` de la ludoteca; el resto, solo
   ver. Hoy edita solo quien la cargó. Si edita otra persona, los jugadores siguen siendo los de la lista de quien la cargó.
2. **¿Ser parte de un bar deja ver las partidas de todos?** Con la regla, sí (el caso de la clienta), con nombres y notas.
   En una casa está bien; en un lugar público quizás convenga que `read` muestre los juegos y solo las partidas propias.
3. **La misma partida cargada dos veces** (Marea y Zeus): la base no lo impide. Propuesta: avisar si ya hay una de ese
   juego, ese día y en esa ludoteca, sin bloquear.
4. **Al salir de una ludoteca** se dejan de ver sus partidas, salvo las que uno cargó o jugó.

## Orden sugerido

1. Ver las partidas que uno jugó (regla sin ludotecas) y el control del punto 2. Ya resuelve el caso del bar.
2. Mover la principal, varias ludotecas por usuario y elegir la ludoteca al cargar.
3. Compartir ludotecas con permisos. Resuelve el caso de Casa.
4. Filtro por ludoteca (se suma al issue #193).
