# @paiol/musica

A viola do Paiol e os sons de verdade da roça. Não depende de Three nem do jogo: recebe um `AudioContext` e o momento.

```ts
const musica = new Musica(context, saida, 'som/');   // pasta dos arquivos, relativa à página
void musica.open();                                   // busca os arquivos; sem eles, segue sem erro
musica.update(dt, moment);                            // todo quadro
musica.touch();    // o mouse passou sobre um botão, peça ou casa: uma corda responde no acorde da hora
musica.strum();    // uma peça foi colocada: a mão desce as cordas
musica.cheer();    // pedido atendido, família chegando
musica.setVolume('music', 0.6); musica.setVolume('nature', 1);
musica.nature.say('sino', 0.4); // um som solto; devolve false quando o arquivo não veio
musica.nature.ready             // false: use os passarinhos e grilos feitos em código
```

`Moment` está em `src/moment.ts`. `feastDistance` é a distância, em metros, do ponto para onde a câmera olha até quem toca.

## O que ela faz

| No jogo | Na música |
| --- | --- |
| Dia, nas águas | "Terreiro" |
| Dia, na seca | "Estrada de terra" |
| Chuva | "Garoa", mais lenta e abafada |
| Noite | "Candeeiro", quase só viola |
| São João e quermesse | "Fogueira no largo": longe é um murmúrio, perto abre e a outra música para no fim da frase |
| Folia de reis | "Bandeira de Reis" |
| Vizinhos | com 2 entra a segunda viola em terças; com 5, a sanfona ao fundo; a percussão cresce junto |
| Peça na mão | o polegar dobra o passo e o som clareia |
| Menu aberto ou dentro de casa | fica atrás da parede |

Entre uma música e outra a roça fica sozinha de 9 a 23 segundos. A troca espera o fim da frase.

## Arquivos

Os `.ogg` ficam em `apps/game/public/som/` (Opus, 4 MB). Sem `viola.ogg` e `bordao.ogg` as cordas são calculadas na hora: a
música é a mesma, com timbre mais simples. Sem os outros, a natureza fica muda. Uma página aberta direto do disco
(`file://`) não consegue buscar os arquivos e cai nesse mesmo caso.

`ferramentas/viola.py`, `ferramentas/natureza.py` e `ferramentas/sagui.py` refazem os arquivos a partir das gravações de `CREDITOS.md`.
