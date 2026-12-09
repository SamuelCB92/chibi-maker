/**
 * Fazedor de Prompts enxuto para Gemini (Caminho 1):
 * - Padrão em Português (PT), com alternativa em Inglês (EN).
 * - 'base': variações de roupa/pose a partir do Template Mestre (sem roupa).
 * - Demais camadas: peças isoladas em fundo branco puro (#FFFFFF) para encaixar na Mesa de Encaixe.
 */

export const PROMPT_MODULE_META = {
  base: {
    modes: [
      {
        id: "new_outfit",
        label: {
          pt: "Nova Roupa a partir do Template Mestre",
          en: "New Outfit from Master Template",
        },
      },
      {
        id: "from_scratch",
        label: {
          pt: "Criar Template Mestre do Zero",
          en: "Create Master Template from Scratch",
        },
      },
    ],
    defaultMode: "new_outfit",
    placeholder: {
      pt: "Ex: um vestido preto gótico fofo com renda branca e laço roxo na gola",
      en: "e.g. a cute black gothic dress with white lace trim and a purple collar bow",
    },
    examples: {
      pt: [
        "vestido preto gótico fofo com renda branca e laço roxo na gola",
        "moletom oversized bege com capuz e saia plissada",
        "pijama fofo azul pastel de algodão com botões brancos",
      ],
      en: [
        "cute black gothic dress with white lace trim and purple bow",
        "oversized beige hoodie with pleated skirt",
        "pastel blue cotton pajama set with white buttons",
      ],
    },
    tip: {
      pt: "Anexe o Template Mestre no Gemini, gere a imagem, salve na pasta gemini/ do projeto e abra em Entrada Gemini para encaixar!",
      en: "Attach your Master Template in Gemini, save the output to your project's gemini/ folder, and open Gemini Inbox to import!",
    },
  },
  extras: {
    modes: [
      {
        id: "isolated",
        label: {
          pt: "Peça Isolada (fundo branco #FFFFFF)",
          en: "Isolated Piece (#FFFFFF white background)",
        },
      },
    ],
    defaultMode: "isolated",
    placeholder: {
      pt: "Ex: blush rosado suave em formato oval para as duas bochechas",
      en: "e.g. soft pink oval cheek blush for both cheeks",
    },
    examples: {
      pt: [
        "blush rosado suave nas duas bochechas",
        "gota de suor estilo anime",
        "estrelinhas e brilhos fofos",
      ],
      en: [
        "soft pink cheek blush",
        "anime sweat drop",
        "cute sparkles and stars",
      ],
    },
    tip: {
      pt: "Gere SEM anexar o Template para vir só o efeito isolado. Salve em gemini/ e encaixe no rosto usando Tamanho da peça (2%–250%).",
      en: "Generate WITHOUT attaching the Template so only the isolated effect is drawn. Save to gemini/ and resize cleanly over the face.",
    },
  },
  olhos: {
    modes: [
      {
        id: "isolated",
        label: {
          pt: "Peça Isolada (fundo branco #FFFFFF)",
          en: "Isolated Piece (#FFFFFF white background)",
        },
      },
    ],
    defaultMode: "isolated",
    placeholder: {
      pt: "Ex: par de olhos grandes felizes brilhando com estrelinhas",
      en: "e.g. pair of big happy sparkling eyes with star highlights",
    },
    examples: {
      pt: [
        "par de olhos grandes fechados sorrindo em arco feliz",
        "par de olhos brilhantes com estrelinhas de empolgação",
        "par de olhos semicerrados com cara de tédio",
      ],
      en: [
        "happy closed curved smiling eyes",
        "big sparkling excited eyes with stars",
        "half-closed bored eyes",
      ],
    },
    tip: {
      pt: "Gere SEM anexar o Template para vir só o par de olhos limpo em fundo branco. Salve em gemini/ e posicione na Mesa de Encaixe.",
      en: "Generate WITHOUT attaching the Template for a clean pair of eyes on white. Save to gemini/ and align on the Alignment Desk.",
    },
  },
  bocas: {
    modes: [
      {
        id: "isolated",
        label: {
          pt: "Peça Isolada (fundo branco #FFFFFF)",
          en: "Isolated Piece (#FFFFFF white background)",
        },
      },
    ],
    defaultMode: "isolated",
    placeholder: {
      pt: "Ex: sorriso aberto alegre ou boquinha de gato :3",
      en: "e.g. cheerful open smile or cute cat mouth :3",
    },
    examples: {
      pt: [
        "sorriso aberto alegre mostrando língua",
        "boquinha de gato fofa (:3)",
        "boca aberta em choque/surpresa",
      ],
      en: [
        "happy open smiling mouth",
        "cute cat mouth (:3)",
        "surprised shocked open mouth",
      ],
    },
    tip: {
      pt: "Gere SEM anexar o Template. Se a boca vier grande, basta diminuir o controle Tamanho da peça (vai até 2%!) na Mesa de Encaixe.",
      en: "Generate WITHOUT attaching the Template. Use Piece Size (down to 2%!) on the Alignment Desk to fit it cleanly.",
    },
  },
  sobrancelhas: {
    modes: [
      {
        id: "isolated",
        label: {
          pt: "Peça Isolada (fundo branco #FFFFFF)",
          en: "Isolated Piece (#FFFFFF white background)",
        },
      },
    ],
    defaultMode: "isolated",
    placeholder: {
      pt: "Ex: par de sobrancelhas inclinadas de raiva",
      en: "e.g. pair of angled angry eyebrows",
    },
    examples: {
      pt: [
        "par de sobrancelhas arqueadas de surpresa",
        "par de sobrancelhas franzidas de raiva",
        "par de sobrancelhas caídas de tristeza",
      ],
      en: [
        "raised surprised eyebrows",
        "furrowed angry eyebrows",
        "worried sad drooping eyebrows",
      ],
    },
    tip: {
      pt: "Gere SEM anexar o Template, salve em gemini/ e ajuste o tamanho e a altura sobre a testa na Mesa de Encaixe.",
      en: "Generate WITHOUT attaching the Template, save to gemini/, and position on the forehead using the Alignment Desk.",
    },
  },
  acessorios: {
    modes: [
      {
        id: "isolated",
        label: {
          pt: "Peça Isolada (fundo branco #FFFFFF)",
          en: "Isolated Piece (#FFFFFF white background)",
        },
      },
    ],
    defaultMode: "isolated",
    placeholder: {
      pt: "Ex: óculos redondos dourados ou chapéu de bruxa pequeno",
      en: "e.g. round gold glasses or tiny witch hat",
    },
    examples: {
      pt: [
        "óculos redondos de armação fina dourada",
        "chapéu de bruxa fofo inclinado",
        "fone de ouvido gamer com orelhinhas de gato",
      ],
      en: [
        "thin round gold-frame glasses",
        "cute tilted mini witch hat",
        "cat-ear gaming headphones",
      ],
    },
    tip: {
      pt: "Salve o acessório gerado na pasta gemini/ e use Mover, Tamanho e Girar na Mesa de Encaixe para encaixar na cabeça.",
      en: "Save the generated accessory to gemini/ and use Move, Piece Size, and Rotate on the Alignment Desk.",
    },
  },
};

const ISOLATED_LABELS_EN = {
  extras: "chibi facial effect / cheek blush",
  olhos: "pair of chibi eyes",
  bocas: "chibi mouth expression",
  sobrancelhas: "pair of chibi eyebrows",
  acessorios: "chibi accessory",
};

const ISOLATED_LABELS_PT = {
  extras: "efeito facial chibi / blush",
  olhos: "par de olhos chibi",
  bocas: "boca / expressão chibi",
  sobrancelhas: "par de sobrancelhas chibi",
  acessorios: "acessório chibi",
};

export function buildModulePrompt({ layerId, mode, description, lang = "pt" }) {
  const cleanDesc = (description || "").trim();
  const isPt = lang !== "en";

  if (layerId === "base" && mode === "new_outfit") {
    const descText =
      cleanDesc || (isPt ? "[DESCREVA A ROUPA AQUI]" : "[DESCRIBE THE OUTFIT HERE]");

    if (isPt) {
      return [
        `Edite a imagem da personagem anexada vestindo-a com uma nova roupa: ${descText}.`,
        `TRAVAS OBRIGATÓRIAS (NÃO ALTERE):\n- Mantenha EXATAMENTE a mesma personagem, estilo de traço, espessura de contorno, pintura, proporções chibi, formato e posição da cabeça, formato e cor do cabelo da imagem anexada.\n- Mantenha EXATAMENTE a mesma pose em pé, posição dos braços, mãos, pernas, ângulo de câmera e enquadramento. Não dê zoom, não corte e não desloque a personagem.\n- MANTENHA O ROSTO 100% LISO E VAZIO exatamente como na referência: NÃO desenhe olhos, NÃO desenhe sobrancelhas, NÃO desenhe boca, NÃO desenhe nariz e NÃO desenhe blush. Apenas a pele lisa do rosto.\n- Mantenha o caimento natural do cabelo da referência, com as mechas frontais caindo normalmente por cima dos ombros e da gola da roupa nova.`,
        `FUNDO:\n- Fundo branco puro sólido e completamente chapado (#FFFFFF) de ponta a ponta.\n- SEM sombra no chão, SEM degradê, SEM tom cinza/bege, SEM cenário, SEM texto e SEM objetos extras.`,
      ].join("\n\n");
    }

    return [
      `Edit the attached character image by dressing her in a new outfit: ${descText}.`,
      `STRICT LOCKS (DO NOT CHANGE):\n- Keep the EXACT same character, art style, lineart thickness, coloring style, chibi proportions, head shape, head position, hair shape, and hair color from the attached image.\n- Keep the EXACT same standing pose, arm positions, hand positions, leg positions, camera angle, and canvas framing. Do not zoom in, zoom out, crop, or shift the character.\n- KEEP THE FACE 100% BLANK AND FEATURELESS exactly like the reference: DO NOT draw eyes, DO NOT draw eyebrows, DO NOT draw a mouth, DO NOT draw a nose, and DO NOT draw blush. Only blank smooth skin on the face.\n- Keep the character's hair layers natural so the front hair strands fall cleanly in front of the shoulders and collar of the new outfit.`,
      `BACKGROUND:\n- Pure flat solid white background (#FFFFFF), completely uniform from edge to edge.\n- NO floor shadow, NO cast shadow, NO gradients, NO gray tint, NO scenery, NO text, and NO extra objects.`,
    ].join("\n\n");
  }

  if (layerId === "base" && mode === "from_scratch") {
    const descText =
      cleanDesc || (isPt ? "[descreva sua personagem chibi]" : "[describe your chibi character]");

    if (isPt) {
      return [
        `Ilustração 2D de corpo inteiro de uma personagem chibi em vista frontal: ${descText}.`,
        `ROSTO COMPLETAMENTE LISO: desenhe a cabeça e o rosto sem olhos, sem sobrancelhas, sem boca e sem blush (apenas a pele lisa do rosto, para servir de base modular de expressões).`,
        `ENQUADRAMENTO E FUNDO: personagem centralizada de corpo inteiro com margem confortável ao redor (proporção vertical ~1:1), fundo branco puro sólido (#FFFFFF), sem sombra no chão, sem degradê e sem texto.`,
      ].join("\n\n");
    }

    return [
      `Full-body 2D chibi character illustration facing straight forward: ${descText}.`,
      `BLANK FEATURELESS FACE: draw the head and face completely smooth with NO eyes, NO eyebrows, NO mouth, and NO blush (blank skin only, to be used as a modular expression base).`,
      `FRAMING & BACKGROUND: centered full-body character with comfortable margins (vertical ~1:1 framing), flat pure solid white background (#FFFFFF), NO floor shadow, NO gradients, NO text.`,
    ].join("\n\n");
  }

  const target = isPt ? ISOLATED_LABELS_PT[layerId] : ISOLATED_LABELS_EN[layerId];
  const descText =
    cleanDesc || (isPt ? `[descreva aqui: ${target}]` : `[describe here: ${target}]`);

  if (isPt) {
    const negative =
      layerId === "acessorios"
        ? `NÃO desenhe personagem, cabeça, manequim nem mãos — desenhe APENAS o acessório isolado em vista frontal, centralizado.`
        : `NÃO desenhe cabeça, rosto, contorno facial, pele, cabelo nem corpo — desenhe APENAS a feição isolada flutuando no centro.`;

    return [
      `Ilustração 2D modular isolada de ${target} em estilo chibi anime: ${descText}.`,
      `ISOLAMENTO RIGOROSO: ${negative}`,
      `FUNDO: fundo branco puro sólido e chapado (#FFFFFF), sem sombra, sem degradê, sem moldura e sem texto, com contornos limpos.`,
    ].join("\n\n");
  }

  const negativeEn =
    layerId === "acessorios"
      ? `Do NOT draw any character, head, mannequin, or hands — draw ONLY the isolated front-facing accessory centered in the frame.`
      : `Do NOT draw any head, face outline, skin, hair, or body — draw ONLY the isolated facial feature floating cleanly in the center.`;

  return [
    `Isolated 2D anime chibi modular sprite of ${target}: ${descText}.`,
    `STRICT ISOLATION: ${negativeEn}`,
    `BACKGROUND: flat pure solid white background (#FFFFFF), NO shadows, NO gradients, NO borders, NO text, crisp clean outlines.`,
  ].join("\n\n");
}
