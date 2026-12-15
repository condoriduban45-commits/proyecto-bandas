import crypto from 'node:crypto';
import { Prisma, PrismaClient, RoleCode } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INITIAL_COMPOSICIONES } from '../../src/data/initialCompositions.ts';
import { INITIAL_DATABASE } from '../../src/data/initialDatabase.ts';
import { CATALOGO_INSTRUMENTOS_BANDA } from '../../src/utils/musicTheoryEngine.ts';
import { bandStatusToDb, eventStatusToDb, instrumentStatusToDb } from '../src/utils/mappers.ts';
import { hashPassword } from '../src/utils/password.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

function deterministicUuid(seedKey: string): string {
  const hash = crypto.createHash('sha256').update(`marchcore:${seedKey}`).digest('hex');
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `a${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join('-');
}

async function main() {
  console.log('[SEED] Iniciando siembra de datos en PostgreSQL (Neon)...');

  // 1. Roles y matriz de permisos
  const roleIdByCode = new Map<string, string>();
  for (const role of INITIAL_DATABASE.permisosRoles) {
    const { rol, descripcion, ...permisos } = role;
    const saved = await prisma.role.upsert({
      where: { codigo: rol as RoleCode },
      create: {
        codigo: rol as RoleCode,
        nombre: rol,
        descripcion,
        permisos,
      },
      update: {
        descripcion,
        permisos,
      },
    });
    roleIdByCode.set(rol, saved.id);
  }

  // 2. Usuarios iniciales (contraseñas hasheadas con bcrypt)
  const userIdMap = new Map<string, string>();
  for (const u of INITIAL_DATABASE.usuarios) {
    const rolId = roleIdByCode.get(u.rol);
    if (!rolId || !u.password) continue;
    const passwordHash = await hashPassword(u.password);
    const fallbackNickname = u.email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '');
    const nickname = (u.nickname || fallbackNickname || `usr_${u.id}`).slice(0, 30);
    const saved = await prisma.user.upsert({
      where: { email: u.email.toLowerCase() },
      create: {
        id: deterministicUuid(u.id),
        rolId,
        nombre: u.nombre,
        nickname,
        email: u.email.toLowerCase(),
        passwordHash,
        cargo: u.cargo,
        institucion: u.institucion,
        telefono: u.telefono,
        avatarUrl: u.avatar,
        biografia: u.biografia,
        activo: u.activo,
      },
      update: {
        rolId,
        nombre: u.nombre,
        cargo: u.cargo,
        institucion: u.institucion,
        telefono: u.telefono,
        activo: u.activo,
      },
    });
    userIdMap.set(u.id, saved.id);
  }

  // 3. Secciones estándar de banda
  const sectionSpecs = [
    { codigo: 'viento_metal', nombre: 'Viento Metal', colorHex: '#38BDF8', orden: 1 },
    { codigo: 'viento_madera', nombre: 'Viento Madera', colorHex: '#34D399', orden: 2 },
    { codigo: 'bateria_percusion', nombre: 'Batería / Percusión', colorHex: '#F59E0B', orden: 3 },
    { codigo: 'ensamble_pit', nombre: 'Ensamble Pit', colorHex: '#A78BFA', orden: 4 },
    { codigo: 'guardia_honor', nombre: 'Guardia de Honor', colorHex: '#F43F5E', orden: 5 },
    { codigo: 'bastoneras_direccion', nombre: 'Bastoneras / Dirección', colorHex: '#FACC15', orden: 6 },
  ];
  const sectionIdMap = new Map<string, string>();
  for (const sec of sectionSpecs) {
    const saved = await prisma.section.upsert({
      where: { codigo: sec.codigo },
      create: sec,
      update: sec,
    });
    sectionIdMap.set(sec.nombre, saved.id);
  }

  // 4. Bandas
  const bandIdMap = new Map<string, string>();
  for (const b of INITIAL_DATABASE.bandas) {
    const id = deterministicUuid(b.id);
    const instructorId = b.instructorId ? userIdMap.get(b.instructorId) ?? null : null;
    await prisma.band.upsert({
      where: { id },
      create: {
        id,
        nombre: b.nombre,
        institucion: b.institucion,
        logotipo: b.logotipo,
        ubicacion: b.ubicacion,
        fechaCreacion: new Date(b.fechaCreacion),
        descripcion: b.descripcion,
        instructorId,
        instructorResponsable: b.instructorResponsable,
        cantidadMeta: b.cantidadMeta,
        estado: bandStatusToDb[b.estado] ?? 'Activa',
        colorDistintivo: b.colorDistintivo,
      },
      update: {
        nombre: b.nombre,
        institucion: b.institucion,
        logotipo: b.logotipo,
        ubicacion: b.ubicacion,
        instructorId,
        instructorResponsable: b.instructorResponsable,
        cantidadMeta: b.cantidadMeta,
        estado: bandStatusToDb[b.estado] ?? 'Activa',
        colorDistintivo: b.colorDistintivo,
      },
    });
    bandIdMap.set(b.id, id);
  }

  // 5. Estudiantes
  const studentIdMap = new Map<string, string>();
  for (const est of INITIAL_DATABASE.estudiantes) {
    const id = deterministicUuid(est.id);
    const bandaId = bandIdMap.get(est.bandaId) ?? deterministicUuid(est.bandaId);
    const seccionId = sectionIdMap.get(est.seccion) ?? null;
    await prisma.student.upsert({
      where: { id },
      create: {
        id,
        bandaId,
        seccionId,
        numeroIntegrante: est.numeroIntegrante,
        nombreCompleto: est.nombreCompleto,
        fotografiaUrl: est.fotografia,
        edad: est.edad,
        curso: est.curso,
        instrumento: est.instrumento,
        seccion: est.seccion,
        fechaIngreso: new Date(est.fechaIngreso),
        observaciones: est.observaciones,
        estado: est.estado,
      },
      update: {
        bandaId,
        seccionId,
        nombreCompleto: est.nombreCompleto,
        edad: est.edad,
        curso: est.curso,
        instrumento: est.instrumento,
        seccion: est.seccion,
        observaciones: est.observaciones,
        estado: est.estado,
      },
    });
    studentIdMap.set(est.id, id);
  }

  // 6. Inventario de Instrumentos y Préstamos
  const instrumentIdMap = new Map<string, string>();
  for (const inst of INITIAL_DATABASE.instrumentos) {
    const id = deterministicUuid(inst.id);
    const bandaId = bandIdMap.get(inst.bandaId) ?? deterministicUuid(inst.bandaId);
    const responsableEstudianteId = inst.responsableId
      ? studentIdMap.get(inst.responsableId) ?? null
      : null;
    await prisma.instrument.upsert({
      where: { numeroSerie: inst.numeroSerie },
      create: {
        id,
        bandaId,
        nombre: inst.nombre,
        tipo: inst.tipo,
        marca: inst.marca,
        modelo: inst.modelo,
        numeroSerie: inst.numeroSerie,
        estado: instrumentStatusToDb[inst.estado] ?? 'Disponible',
        responsableEstudianteId,
        responsableNombre: inst.responsableNombre,
        fechaAsignacion: inst.fechaAsignacion ? new Date(inst.fechaAsignacion) : null,
        observaciones: inst.observaciones,
      },
      update: {
        nombre: inst.nombre,
        tipo: inst.tipo,
        marca: inst.marca,
        modelo: inst.modelo,
        estado: instrumentStatusToDb[inst.estado] ?? 'Disponible',
        responsableEstudianteId,
        responsableNombre: inst.responsableNombre,
      },
    });
    instrumentIdMap.set(inst.id, id);
  }

  for (const asg of INITIAL_DATABASE.asignaciones) {
    const id = deterministicUuid(asg.id);
    const instrumentoId = instrumentIdMap.get(asg.instrumentoId);
    const estudianteId = studentIdMap.get(asg.estudianteId);
    if (!instrumentoId || !estudianteId) continue;
    await prisma.instrumentLoan.upsert({
      where: { id },
      create: {
        id,
        instrumentoId,
        estudianteId,
        fechaAsignacion: new Date(asg.fechaAsignacion),
        estadoPrestamo: asg.fechaDevolucion ? 'Devuelto' : 'Activo',
        fechaDevolucion: asg.fechaDevolucion ? new Date(asg.fechaDevolucion) : null,
        estadoEntrega: asg.estadoEntrega,
        observaciones: asg.observaciones,
      },
      update: {},
    });
  }

  // 7. Catálogo de Instrumentos Musicales (Partituras)
  for (const cat of CATALOGO_INSTRUMENTOS_BANDA) {
    await prisma.instrumentCatalog.upsert({
      where: { id: cat.id },
      create: {
        id: cat.id,
        codigo: cat.codigo,
        nombre: cat.nombre,
        familia: cat.familia,
        claveDefecto: cat.claveDefecto,
        semitonosTransposicion: cat.semitonosTransposicion,
        tonalidadLabel: cat.tonalidadLabel,
        registroMinMidi: cat.registroMinMidi,
        registroMaxMidi: cat.registroMaxMidi,
        registroTexto: cat.registroTexto,
        timbreSynth: cat.timbre,
        midiProgram: cat.midiProgram,
        esPercusion: cat.esPercusion,
      },
      update: {
        nombre: cat.nombre,
        familia: cat.familia,
        timbreSynth: cat.timbre,
      },
    });
  }

  // 8. Biblioteca Musical
  const libraryIdMap = new Map<string, string>();
  for (const arc of INITIAL_DATABASE.archivosMusicales) {
    const id = deterministicUuid(arc.id);
    const bandaId = bandIdMap.get(arc.bandaId) ?? deterministicUuid(arc.bandaId);
    await prisma.musicLibraryItem.upsert({
      where: { id },
      create: {
        id,
        bandaId,
        nombre: arc.nombre,
        categoria: arc.categoria,
        descripcion: arc.descripcion,
        duracion: arc.duracion,
        tonalidad: arc.tonalidad,
        bpm: arc.bpm,
        compas: arc.compas,
        fechaSubida: new Date(arc.fechaSubida),
        instrumentoDestino: arc.instrumentoDestino ?? null,
        arreglista: arc.arreglista ?? null,
        synthPreset: arc.synthPreset ?? null,
        notasPartitura: arc.notasPartitura
          ? (arc.notasPartitura as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      },
      update: {},
    });
    libraryIdMap.set(arc.id, id);
  }

  // 9. Composiciones (Partituras)
  const compIdMap = new Map<string, string>();
  for (const comp of INITIAL_COMPOSICIONES) {
    const id = deterministicUuid(comp.id);
    const bandaId = bandIdMap.get(comp.bandaId) ?? deterministicUuid(comp.bandaId);
    const existing = await prisma.composition.findUnique({ where: { id } });
    if (!existing) {
      await prisma.composition.create({
        data: {
          id,
          bandaId,
          titulo: comp.titulo,
          subtitulo: comp.subtitulo,
          compositor: comp.compositor,
          arreglista: comp.arreglista,
          descripcion: comp.descripcion,
          observaciones: comp.observaciones,
          genero: comp.genero,
          dificultad: comp.dificultad,
          carpeta: comp.carpeta,
          tonalidadConcierto: comp.tonalidadConcierto,
          indicacionCompas: comp.indicacionCompas,
          bpm: comp.bpm,
          anacrusaPulsos: comp.anacrusaPulsos ?? 0,
          autorNombre: comp.autor,
          compases: {
            create: comp.compases.map((m) => ({
              numeroCompas: m.numero,
              indicacionCompas: m.indicacionCompas ?? null,
              armaduraConcierto: m.armaduraConcierto ?? null,
              barraInicio: m.barraInicio ?? 'simple',
              barraFin: m.barraFin ?? 'simple',
              navegacion: m.navegacion ?? 'ninguno',
              tempoCambio: m.tempoCambio ?? null,
              textoExpresion: m.textoExpresion ?? null,
            })),
          },
        },
      });
      for (let idx = 0; idx < comp.pentagramas.length; idx++) {
        const p = comp.pentagramas[idx];
        const staff = await prisma.compositionStaff.create({
          data: {
            composicionId: id,
            instrumentoCatalogoId: p.instrumentoId,
            nombreMostrar: p.nombreMostrar,
            abreviatura: p.abreviatura,
            orden: idx + 1,
            clave: p.clave,
            semitonosTransposicion: p.semitonosTransposicion,
            esPercusion: p.esPercusion,
            timbre: p.timbre,
            midiProgram: p.midiProgram,
            volumen: p.volumen,
            mute: p.mute,
            solo: p.solo,
          },
        });
        const notes: Prisma.ScoreNoteEventCreateManyInput[] = [];
        for (const [mNum, rawArr] of Object.entries(p.notasPorCompas)) {
          const arr = Array.isArray(rawArr) ? rawArr : [];
          for (const n of arr) {
            notes.push({
              pentagramaId: staff.id,
              numeroCompas: Number(mNum),
              pulsoInicio: n.pulsoInicio,
              duracion: n.duracion,
              esSilencio: n.esSilencio,
              midiConcierto: n.midiConcierto,
              alteracionExplicita: n.alteracionExplicita ?? 'ninguna',
              puntillo: Boolean(n.puntillo),
              ligadura: Boolean(n.ligadura),
              tresillo: Boolean(n.tresillo),
              dinamica: n.dinamica ?? null,
              articulacion: n.articulacion ?? 'ninguna',
              expresion: n.expresion ?? null,
            });
          }
        }
        if (notes.length > 0) {
          await prisma.scoreNoteEvent.createMany({ data: notes });
        }
      }
    }
    compIdMap.set(comp.id, id);
  }

  // 10. Coreografías
  const choreoIdMap = new Map<string, string>();
  for (const cor of INITIAL_DATABASE.coreografias) {
    const id = deterministicUuid(cor.id);
    const bandaId = bandIdMap.get(cor.bandaId) ?? deterministicUuid(cor.bandaId);
    const existing = await prisma.choreography.findUnique({ where: { id } });
    if (!existing) {
      await prisma.choreography.create({
        data: {
          id,
          bandaId,
          nombre: cor.nombre,
          descripcion: cor.descripcion,
          tipoCampo: cor.tipoCampo,
          anchoPersonalizado: cor.anchoPersonalizado,
          altoPersonalizado: cor.altoPersonalizado,
          bpm: cor.bpm,
          compas: cor.compas,
          composicionId: cor.composicionId ? compIdMap.get(cor.composicionId) ?? null : null,
          musicaTitulo: cor.musicaTitulo ?? null,
          autorNombre: cor.autor,
        },
      });
      for (const esc of cor.escenas) {
        const scene = await prisma.choreographyScene.create({
          data: {
            coreografiaId: id,
            orden: esc.orden,
            nombre: esc.nombre,
            conteos: esc.conteos,
            compasInicio: esc.compasInicio,
            compasFin: esc.compasFin,
            formacion: esc.formacion,
            notas: esc.notas,
          },
        });
        if (esc.posiciones.length > 0) {
          await prisma.performerPosition.createMany({
            data: esc.posiciones.map((p) => ({
              escenaId: scene.id,
              integranteId: p.integranteId,
              estudianteId: p.estudianteId ? studentIdMap.get(p.estudianteId) ?? null : null,
              numero: p.numero,
              nombre: p.nombre,
              instrumento: p.instrumento,
              seccion: p.seccion,
              color: p.color,
              x: p.x,
              y: p.y,
              orientacion: p.orientacion,
              trayectoriaTipo: p.trayectoriaTipo ?? 'recta',
              curvatura: p.curvatura ?? 0,
            })),
          });
        }
      }
    }
    choreoIdMap.set(cor.id, id);
  }

  // 11. Ensayos y Asistencia
  for (const ens of INITIAL_DATABASE.ensayos) {
    const id = deterministicUuid(ens.id);
    const bandaId = bandIdMap.get(ens.bandaId) ?? deterministicUuid(ens.bandaId);
    const existing = await prisma.rehearsal.findUnique({ where: { id } });
    if (!existing) {
      await prisma.rehearsal.create({
        data: {
          id,
          bandaId,
          fecha: new Date(ens.fecha),
          horaInicio: ens.horaInicio,
          horaFin: ens.horaFin,
          lugar: ens.lugar,
          seccion: ens.seccion,
          objetivo: ens.objetivo,
          actividades: ens.actividades as unknown as Prisma.InputJsonValue,
          observaciones: ens.observaciones,
          asistencias: {
            create: ens.asistencias
              .map((a) => {
                const estudianteId = studentIdMap.get(a.estudianteId);
                return estudianteId
                  ? { estudianteId, estado: a.estado, nota: a.nota }
                  : null;
              })
              .filter((x): x is NonNullable<typeof x> => Boolean(x)),
          },
        },
      });
    }
  }

  // 12. Eventos
  const eventIdMap = new Map<string, string>();
  for (const evt of INITIAL_DATABASE.eventos) {
    const id = deterministicUuid(evt.id);
    const bandaId = bandIdMap.get(evt.bandaId) ?? deterministicUuid(evt.bandaId);
    await prisma.event.upsert({
      where: { id },
      create: {
        id,
        bandaId,
        nombre: evt.nombre,
        fecha: new Date(evt.fecha),
        hora: evt.hora,
        ubicacion: evt.ubicacion,
        institucionOrganizadora: evt.institucionOrganizadora,
        programaMusical: evt.programaMusical as unknown as Prisma.InputJsonValue,
        ordenPresentacion: evt.ordenPresentacion,
        integrantesParticipantes: evt.integrantesParticipantes,
        uniformesNecesarios: evt.uniformesNecesarios,
        instrumentosNecesarios: evt.instrumentosNecesarios,
        estado: eventStatusToDb[evt.estado] ?? 'Confirmado',
        observaciones: evt.observaciones,
      },
      update: {},
    });
    eventIdMap.set(evt.id, id);
  }

  // 13. Repertorio
  for (const rep of INITIAL_DATABASE.repertorios) {
    const id = deterministicUuid(rep.id);
    const bandaId = bandIdMap.get(rep.bandaId) ?? deterministicUuid(rep.bandaId);
    await prisma.repertoire.upsert({
      where: { id },
      create: {
        id,
        bandaId,
        titulo: rep.titulo,
        compositor: rep.compositor,
        tonalidad: rep.tonalidad,
        bpm: rep.bpm,
        compas: rep.compas,
        duracion: rep.duracion,
        partituraId: rep.partituraId ? libraryIdMap.get(rep.partituraId) ?? null : null,
        audioId: rep.audioId ? libraryIdMap.get(rep.audioId) ?? null : null,
        coreografiaId: rep.coreografiaId ? choreoIdMap.get(rep.coreografiaId) ?? null : null,
        eventoAsignadoId: rep.eventoAsignadoId ? eventIdMap.get(rep.eventoAsignadoId) ?? null : null,
        solosYSecciones: rep.solosYSecciones as unknown as Prisma.InputJsonValue,
        observaciones: rep.observaciones,
      },
      update: {},
    });
  }

  // 14. Configuración del sistema
  await prisma.systemConfig.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      ...INITIAL_DATABASE.configuracion,
    },
    update: {},
  });

  console.log('[SEED] Siembra completada correctamente.');
}

main()
  .catch((err) => {
    console.error('[SEED] Error durante la siembra:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
