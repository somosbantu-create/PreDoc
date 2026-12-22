// Desenho dos elementos do grafo 3D. Cada tipo tem uma forma própria, para dar para ler o mapa
// sem depender só da cor: imagem mostra a própria miniatura, vídeo é uma tela, texto é uma folha,
// pessoa é uma esfera com anel, locação é um marcador, pasta é uma órbita que contém os arquivos.
import type * as Three from 'three';

type T = typeof Three;
type SpriteCtor = new (t: string) => Three.Object3D & Record<string, unknown>;

export type Estado = 'normal' | 'selecionado' | 'vizinho' | 'apagado';

export type NoDesenho = {
  id: string;
  tipo: string;
  titulo: string;
  val: number;
  miniatura?: string | null;
};

// Tipos que são pontos de referência do mapa: o nome fica sempre visível.
export const TIPOS_ANCORA = new Set(['pasta', 'pessoa', 'locacao', 'conceito']);

const texturas = new Map<string, Three.Texture>();

function textura(THREE: T, url: string) {
  let t = texturas.get(url);
  if (!t) {
    t = new THREE.TextureLoader().load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    texturas.set(url, t);
  }
  return t;
}

function rotulo(Sprite: SpriteCtor, texto: string, y: number, forte: boolean, apagado: boolean) {
  const s = new Sprite(texto.length > 34 ? `${texto.slice(0, 32)}…` : texto);
  Object.assign(s, {
    color: apagado ? '#4a4a4a' : forte ? '#f2f0ef' : '#b4b5b5',
    textHeight: forte ? 4 : 3,
    fontFace: 'Geist, sans-serif',
    fontWeight: forte ? '600' : '400',
    backgroundColor: apagado ? 'rgba(0,0,0,0)' : 'rgba(14,14,14,0.72)',
    padding: 1.2,
    borderRadius: 2,
  });
  s.position.y = y;
  return s;
}

export function desenharNo(
  THREE: T,
  Sprite: SpriteCtor | null,
  no: NoDesenho,
  cor: string,
  estado: Estado,
  mostrarRotulo: boolean
): Three.Object3D {
  const grupo = new THREE.Group();
  const apagado = estado === 'apagado';
  const destaque = estado === 'selecionado';
  const r = 3.6 + Math.sqrt(no.val) * 1.7; // raio de referência
  const opacidade = apagado ? 0.12 : 1;
  const base = new THREE.Color(cor);
  const mat = (extra: Three.MeshLambertMaterialParameters = {}) =>
    new THREE.MeshLambertMaterial({
      color: base,
      emissive: base,
      emissiveIntensity: destaque ? 0.55 : 0.18,
      transparent: apagado,
      opacity: opacidade,
      ...extra,
    });
  let altura = r;

  switch (no.tipo) {
    case 'imagem': {
      // A própria imagem, sempre de frente para a câmera, com moldura fina.
      const lado = r * 2.6;
      if (no.miniatura) {
        const foto = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: textura(THREE, no.miniatura), transparent: true, opacity: apagado ? 0.15 : 1 })
        );
        foto.scale.set(lado, lado, 1);
        grupo.add(foto);
      }
      const moldura = new THREE.Sprite(
        new THREE.SpriteMaterial({ color: destaque ? '#ffffff' : base, transparent: true, opacity: apagado ? 0.06 : no.miniatura ? 0.9 : 0.5 })
      );
      moldura.scale.set(lado * 1.08, lado * 1.08, 1);
      moldura.renderOrder = -1;
      grupo.add(moldura);
      altura = lado * 0.6;
      break;
    }
    case 'video':
    case 'video_online': {
      // Tela 16:9 com um triângulo de "tocar".
      const tela = new THREE.Mesh(new THREE.BoxGeometry(r * 2.8, r * 1.6, r * 0.25), mat({ color: new THREE.Color('#161616'), emissive: new THREE.Color('#000000') }));
      const borda = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(r * 2.8, r * 1.6, r * 0.25)),
        new THREE.LineBasicMaterial({ color: destaque ? '#ffffff' : base, transparent: apagado, opacity: opacidade })
      );
      const tocar = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, r * 0.7, 3), mat());
      tocar.rotation.z = -Math.PI / 2;
      for (const z of [r * 0.2, -r * 0.2]) {
        const t = tocar.clone();
        t.position.z = z;
        t.scale.z = 0.2;
        grupo.add(t);
      }
      grupo.add(tela, borda);
      altura = r * 1.0;
      break;
    }
    case 'audio': {
      // Disco.
      const disco = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.1, r * 0.25, 28), mat());
      disco.rotation.x = Math.PI / 2.6;
      const miolo = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.3, r * 0.3, 16), mat({ color: new THREE.Color('#0e0e0e') }));
      miolo.rotation.x = Math.PI / 2.6;
      grupo.add(disco, miolo);
      break;
    }
    case 'pessoa': {
      // Esfera com anel: personagens são o centro do filme.
      grupo.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat()));
      const anel = new THREE.Mesh(new THREE.TorusGeometry(r * 1.55, r * 0.09, 8, 48), mat({ emissiveIntensity: 0.8 }));
      anel.rotation.x = Math.PI / 2.3;
      grupo.add(anel);
      altura = r * 1.5;
      break;
    }
    case 'locacao': {
      // Marcador de mapa: gota apontando para baixo.
      const cabeca = new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 20, 14), mat());
      cabeca.position.y = r * 0.5;
      const ponta = new THREE.Mesh(new THREE.ConeGeometry(r * 0.8, r * 1.5, 20), mat());
      ponta.rotation.x = Math.PI;
      ponta.position.y = -r * 0.55;
      grupo.add(cabeca, ponta);
      altura = r * 1.4;
      break;
    }
    case 'pasta': {
      // Órbita: um núcleo pequeno e uma casca de linhas, para os arquivos aparecerem em volta.
      grupo.add(new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.45), mat({ emissiveIntensity: 0.6 })));
      grupo.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(r * 1.2, 1)),
          new THREE.LineBasicMaterial({ color: destaque ? '#ffffff' : base, transparent: true, opacity: apagado ? 0.08 : 0.55 })
        )
      );
      altura = r * 1.3;
      break;
    }
    case 'conceito': {
      grupo.add(new THREE.Mesh(new THREE.OctahedronGeometry(r * 1.15), mat({ emissiveIntensity: 0.7, flatShading: true })));
      altura = r * 1.2;
      break;
    }
    case 'assistente': {
      grupo.add(new THREE.Mesh(new THREE.TetrahedronGeometry(r), mat({ flatShading: true })));
      break;
    }
    default: {
      // Texto, link, PDF e outros arquivos: uma folha em pé, com a aba colorida do tipo.
      const folha = new THREE.Mesh(
        new THREE.BoxGeometry(r * 1.9, r * 2.5, r * 0.2),
        mat({ color: new THREE.Color('#d9d7d5'), emissive: new THREE.Color('#d9d7d5'), emissiveIntensity: destaque ? 0.5 : 0.12 })
      );
      const aba = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, r * 0.5, r * 0.26), mat({ emissiveIntensity: 0.5 }));
      aba.position.y = r * 1.0;
      grupo.add(folha, aba);
      altura = r * 1.35;
    }
  }

  if (destaque) {
    // Halo do item aberto.
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(altura * 1.9, 20, 14),
      new THREE.MeshBasicMaterial({ color: '#ffb000', transparent: true, opacity: 0.07, depthWrite: false })
    );
    grupo.add(halo);
  }

  if (Sprite && mostrarRotulo) {
    grupo.add(rotulo(Sprite, no.titulo, -(altura + 5), destaque || TIPOS_ANCORA.has(no.tipo), apagado));
  }
  return grupo;
}
