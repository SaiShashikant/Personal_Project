"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { BLUEPRINTS, type BlueprintNode, type ProjectSkill } from "./blueprints";

function SkillInspector({
  skill,
  onAsk,
  className,
}: {
  skill: ProjectSkill;
  onAsk?: (question: string) => void;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-white/15 bg-black/85 p-3 shadow-2xl backdrop-blur-xl ${className ?? ""}`}>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: skill.color }} />
            <h4 className="text-xs font-semibold tracking-tight text-stone-100">{skill.name}</h4>
            <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
              {skill.category}
            </span>
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-stone-300">{skill.level}</span>
            {skill.metrics ? (
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                {skill.metrics}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-stone-300">
            <strong className="text-stone-100">What It Proves: </strong>
            {skill.interviewProof}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAsk?.(skill.quickPrompt)}
          className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-stone-100 transition-all hover:bg-white hover:text-stone-950 sm:w-auto"
        >
          <span>Ask me</span>
          <span className="text-[10px] text-stone-400">→</span>
        </button>
      </div>
    </div>
  );
}

interface SceneViewportProps {
  target: string | null;
  onSelectNode?: (nodeId: string) => void;
  onAskCopilot?: (question: string) => void;
}

export function SceneViewport({ target, onSelectNode, onAskCopilot }: SceneViewportProps) {
  const activeSystem = useMemo(() => BLUEPRINTS.find((node) => node.id === target) ?? null, [target]);
  const [selectedSkill, setSelectedSkill] = useState<ProjectSkill | null>(null);

  // Sync selected skill when active system changes
  useEffect(() => {
    if (activeSystem) {
      setSelectedSkill((prev) => {
        if (prev && activeSystem.skills.some((s) => s.id === prev.id)) {
          return prev;
        }
        return activeSystem.skills[0] ?? null;
      });
    } else {
      setSelectedSkill(null);
    }
  }, [activeSystem]);

  // When active system changes, auto-select its flagship skill or clear
  const currentSkill = useMemo(() => {
    if (!activeSystem) return null;
    if (selectedSkill && activeSystem.skills.some((s) => s.id === selectedSkill.id)) {
      return selectedSkill;
    }
    return activeSystem.skills[0] ?? null;
  }, [activeSystem, selectedSkill]);

  return (
    <div className="flex w-full min-w-0 flex-1 flex-col gap-3" data-scene-target={target ?? "idle"}>
      {/* 3D Interactive Skill & Architecture Mind-Map Viewport */}
      <div className="relative h-[min(38vh,16rem)] min-h-[12.5rem] w-full overflow-hidden rounded-2xl border border-white/[0.2] bg-black-100 shadow-2xl shadow-black/80 sm:h-[22rem] lg:h-auto lg:min-h-[380px] lg:flex-1">
        <SceneBoundary target={target} fallback={<SceneFallback target={target} onSelect={onSelectNode} />}>
          <Canvas camera={{ position: [0, 3.2, 8.2], fov: 42 }} gl={{ antialias: true, alpha: false }}>
            <color attach="background" args={["#000319"]} />

            {/* Studio Lighting */}
            <ambientLight intensity={0.45} />
            <directionalLight position={[6, 9, 7]} intensity={1.2} color="#ffffff" />
            <directionalLight position={[-6, 4, -3]} intensity={0.6} color="#38bdf8" />
            <pointLight position={[0, 2, 2]} intensity={0.8} color="#a855f7" distance={12} />

            {/* Stable, Cinematic Camera Rig */}
            <MindMapCamera target={target} />

            {/* Subtle Ground Grid - Raycast disabled so it never captures clicks */}
            <gridHelper args={[18, 36, "#1e293b", "#0b1220"]} position={[0, -1.2, 0]} raycast={() => null} />

            {/* Global Inter-system Bus (when overview is visible) */}
            <GlobalSystemBus visible={!target} />

            {/* Architectural System Clusters & Branching Skill Nodes */}
            {BLUEPRINTS.map((node) => (
              <SystemCluster
                key={node.id}
                node={node}
                isActive={target === node.id}
                isDimmed={Boolean(target) && target !== node.id}
                selectedSkillId={currentSkill?.id ?? null}
                onSelectSystem={() => {
                  onSelectNode?.(node.id);
                  setSelectedSkill(node.skills[0] ?? null);
                }}
                onSelectSkill={(skill) => {
                  setSelectedSkill(skill);
                }}
              />
            ))}
          </Canvas>
        </SceneBoundary>

        {/* Minimalist Floating HUD (Top Overlay) */}
        <div className="pointer-events-none absolute top-2 right-2 left-2 flex flex-col gap-2 sm:top-3.5 sm:right-4 sm:left-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full shadow-lg"
                style={{
                  backgroundColor: activeSystem?.color ?? "#94a3b8",
                  boxShadow: activeSystem ? `0 0 12px ${activeSystem.color}` : "none",
                }}
              />
              <p className="text-xs font-semibold tracking-wider uppercase text-stone-200">
                {activeSystem ? activeSystem.label : "Control Room"}
              </p>
              {activeSystem && (
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-stone-400">
                  {activeSystem.badge}
                </span>
              )}
            </div>
            <p className="mt-1 hidden max-w-md text-xs leading-relaxed text-stone-400 sm:block">
              {activeSystem
                ? "Click any branching skill node to inspect technical mastery, interview proof, and verified benchmarks."
                : "Interactive systems & skill constellation. Select a project to expand its architecture tree."}
            </p>
          </div>

          {/* System Selection Tabs */}
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-black/70 p-1 backdrop-blur-md sm:rounded-full">
            {BLUEPRINTS.map((node) => (
              <button
                key={node.id}
                type="button"
                onClick={() => {
                  onSelectNode?.(node.id);
                  setSelectedSkill(node.skills[0] ?? null);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all ${
                  target === node.id
                    ? "bg-purple text-black-100 shadow-md"
                    : "text-white-200 hover:text-white hover:bg-white/10"
                }`}
              >
                {node.id === "architecture" ? "Control Room" : node.label.split(" ")[0]}
              </button>
            ))}
            {target && (
              <button
                type="button"
                onClick={() => {
                  onSelectNode?.("");
                  setSelectedSkill(null);
                }}
                className="rounded-full px-2.5 py-1 text-[10px] text-stone-400 hover:text-white"
                title="Reset View"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {activeSystem && currentSkill ? (
          <SkillInspector
            skill={currentSkill}
            onAsk={onAskCopilot}
            className="pointer-events-auto absolute bottom-3.5 left-4 right-4 hidden lg:block"
          />
        ) : null}
      </div>

      {activeSystem && currentSkill ? (
        <SkillInspector skill={currentSkill} onAsk={onAskCopilot} className="lg:hidden" />
      ) : null}

      {/* Satellite Skill Chips Grid (Below Canvas) */}
      {activeSystem ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
              {activeSystem.label} · Architecture & Skill Nodes ({activeSystem.skills.length})
            </p>
            {activeSystem.websiteUrl ? (
              <a
                href={activeSystem.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300 transition-colors hover:border-sky-400/60 hover:bg-sky-400/20"
              >
                <span>{activeSystem.websiteUrl.replace(/^https?:\/\//, "")}</span>
                <span className="text-[10px]">↗</span>
              </a>
            ) : null}
          </div>
          <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {activeSystem.skills.map((skill) => {
              const isSelected = currentSkill?.id === skill.id;
              return (
                <div
                  key={skill.id}
                  onClick={() => setSelectedSkill(skill)}
                  className={`group w-full cursor-pointer rounded-xl border p-2.5 transition-all duration-200 ${
                    isSelected
                      ? "border-white/40 bg-white/[0.08] ring-1 ring-white/20 shadow-md"
                      : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full transition-transform group-hover:scale-125"
                        style={{ backgroundColor: skill.color }}
                      />
                      <h4 className="text-xs font-medium text-stone-200">{skill.name}</h4>
                    </div>
                    {skill.metrics && (
                      <span className="text-[10px] font-mono text-emerald-400">
                        {skill.metrics.split(":")[0]}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-stone-400 line-clamp-1">{skill.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Overview Mode System Cards */
        <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-3">
          {BLUEPRINTS.map((node) => (
            <div
              key={node.id}
              onClick={() => {
                onSelectNode?.(node.id);
                setSelectedSkill(node.skills[0] ?? null);
              }}
              className="group w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.01] p-3 transition-all duration-200 hover:border-white/20 hover:bg-white/[0.04]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full transition-transform group-hover:scale-125"
                    style={{ backgroundColor: node.color }}
                  />
                  <h3 className="text-xs font-semibold text-stone-200">{node.label}</h3>
                </div>
                <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-stone-400">
                  {node.skills.length} Skills
                </span>
              </div>
              <p className="mt-1 text-[11px] text-stone-400 line-clamp-1">{node.subtitle}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {node.skills.slice(0, 3).map((s) => (
                  <span
                    key={s.id}
                    className="rounded border border-white/5 bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-stone-300"
                  >
                    {s.name.split(" ")[0]}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------
// System Cluster with Dynamic Branching Skills
// -----------------------------------------------------------------------------
function SystemCluster({
  node,
  isActive,
  isDimmed,
  selectedSkillId,
  onSelectSystem,
  onSelectSkill,
}: {
  node: BlueprintNode;
  isActive: boolean;
  isDimmed: boolean;
  selectedSkillId: string | null;
  onSelectSystem: () => void;
  onSelectSkill: (skill: ProjectSkill) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const group = useRef<THREE.Group>(null);

  // Smooth lerp for scale & elevation
  useFrame((_, delta) => {
    if (!group.current) return;
    const targetScale = isActive ? 1.0 : isDimmed ? 0.75 : hovered ? 1.03 : 0.95;
    const currentScale = group.current.scale.x;
    const nextScale = THREE.MathUtils.damp(currentScale, targetScale, 5, delta);
    group.current.scale.set(nextScale, nextScale, nextScale);

    const targetY = isActive ? 0.1 : 0;
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, targetY, 5, delta);
  });

  return (
    <group ref={group} position={node.position}>
      {/* Central Hub Node (Core Project Machine) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectSystem();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          setHovered(true);
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
          setHovered(false);
        }}
      >
        {/* Ground Pedestal */}
        <CyberBlock
          size={[1.8, 0.24, 1.2]}
          position={[0, -0.65, 0]}
          color="#080c14"
          edgeColor={isActive ? node.color : "#475569"}
          edgeWidth={isActive ? 2 : 1}
        />

        {/* Central Core Glass Pillar */}
        <CyberBlock
          size={[1.5, 0.9, 0.9]}
          position={[0, -0.1, 0]}
          color={isActive ? "#0d1522" : "#090d16"}
          edgeColor={isActive ? node.color : hovered ? "#cbd5e1" : "#334155"}
          edgeWidth={isActive ? 2 : 1}
        />

        {/* Pulsing Core Beacon */}
        <mesh position={[0, 0.5, 0]} raycast={() => null}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshBasicMaterial color={node.color} wireframe={!isActive} />
        </mesh>
        <pointLight
          position={[0, 0.5, 0]}
          color={node.color}
          intensity={isActive ? 2.0 : hovered ? 1.2 : 0.5}
          distance={3.2}
        />

        {/* Orbital Base Ring */}
        <mesh position={[0, -0.77, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[1.1, 1.15, 36]} />
          <meshBasicMaterial
            color={node.color}
            transparent
            opacity={isActive ? 0.8 : hovered ? 0.4 : 0.15}
          />
        </mesh>
      </group>

      {/* Dynamic Branching Skill Nodes */}
      {isActive &&
        node.skills.map((skill) => (
          <SkillBranchNode
            key={skill.id}
            skill={skill}
            hubColor={node.color}
            isSelected={selectedSkillId === skill.id}
            onSelect={() => onSelectSkill(skill)}
          />
        ))}
    </group>
  );
}

// -----------------------------------------------------------------------------
// Satellite Skill Node & Glowing Branch Synapse
// -----------------------------------------------------------------------------
function SkillBranchNode({
  skill,
  hubColor,
  isSelected,
  onSelect,
}: {
  skill: ProjectSkill;
  hubColor: string;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const nodeRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  // Smooth bloom expansion from center to target offset
  useFrame((state, delta) => {
    if (!nodeRef.current) return;
    const targetPos = skill.offset;
    nodeRef.current.position.x = THREE.MathUtils.damp(nodeRef.current.position.x, targetPos[0], 5, delta);
    nodeRef.current.position.y = THREE.MathUtils.damp(nodeRef.current.position.y, targetPos[1], 5, delta);
    nodeRef.current.position.z = THREE.MathUtils.damp(nodeRef.current.position.z, targetPos[2], 5, delta);

    // Pulse traveling along the synapse line from origin (0,0,0) to node
    if (pulseRef.current) {
      const t = (state.clock.elapsedTime * 0.9 + Math.abs(skill.offset[0])) % 1;
      pulseRef.current.position.x = THREE.MathUtils.lerp(0, targetPos[0], t);
      pulseRef.current.position.y = THREE.MathUtils.lerp(0, targetPos[1], t);
      pulseRef.current.position.z = THREE.MathUtils.lerp(0, targetPos[2], t);
    }
  });

  const synapseLine = useMemo(() => {
    const points = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(...skill.offset)];
    const geom = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({
      color: isSelected ? skill.color : hovered ? "#e2e8f0" : "#334155",
      linewidth: isSelected ? 2 : 1,
      transparent: true,
      opacity: isSelected ? 0.9 : hovered ? 0.6 : 0.35,
    });
    const line = new THREE.Line(geom, mat);
    line.raycast = () => null; // Prevent synapse line from capturing raycasts
    return line;
  }, [skill.offset, isSelected, hovered, skill.color]);

  return (
    <group>
      {/* Neural Synapse Connection Line */}
      <primitive object={synapseLine} />
      {/* Traveling Synapse Energy Pulse */}
      <mesh ref={pulseRef} raycast={() => null}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshBasicMaterial color={skill.color} />
      </mesh>

      {/* Floating Skill Node */}
      <group
        ref={nodeRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          setHovered(true);
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
          setHovered(false);
        }}
      >
        {/* Glass Gem / Skill Satellite */}
        <CyberBlock
          size={[0.72, 0.28, 0.38]}
          position={[0, 0, 0]}
          color={isSelected ? "#0f172a" : "#090d16"}
          edgeColor={isSelected ? skill.color : hovered ? "#f8fafc" : "#64748b"}
          edgeWidth={isSelected ? 2.5 : 1}
          opacity={isSelected ? 0.95 : 0.85}
        />

        {/* Skill LED Light */}
        <mesh position={[0, 0.2, 0]} raycast={() => null}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshBasicMaterial color={skill.color} />
        </mesh>
        <pointLight
          position={[0, 0.2, 0]}
          color={skill.color}
          intensity={isSelected ? 1.5 : hovered ? 0.9 : 0.3}
          distance={1.6}
        />
      </group>
    </group>
  );
}

// -----------------------------------------------------------------------------
// Cybernetic Glass Block with Sharp Edges
// -----------------------------------------------------------------------------
function CyberBlock({
  size,
  position,
  color,
  edgeColor,
  edgeWidth = 1,
  opacity = 0.88,
}: {
  size: [number, number, number];
  position: [number, number, number];
  color: string;
  edgeColor: string;
  edgeWidth?: number;
  opacity?: number;
}) {
  const boxGeometry = useMemo(() => new THREE.BoxGeometry(...size), [size]);
  const edgesGeometry = useMemo(() => new THREE.EdgesGeometry(boxGeometry), [boxGeometry]);

  return (
    <group position={position}>
      <mesh geometry={boxGeometry}>
        <meshStandardMaterial
          color={color}
          roughness={0.15}
          metalness={0.85}
          transparent
          opacity={opacity}
        />
      </mesh>
      <lineSegments geometry={edgesGeometry} raycast={() => null}>
        <lineBasicMaterial color={edgeColor} linewidth={edgeWidth} transparent opacity={0.9} />
      </lineSegments>
    </group>
  );
}

// -----------------------------------------------------------------------------
// Inter-system Global Data Bus (Overview Mode)
// -----------------------------------------------------------------------------
function GlobalSystemBus({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <group position={[0, -1.18, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[6.2, 0.05]} />
        <meshBasicMaterial color="#334155" transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

// -----------------------------------------------------------------------------
// Stable Camera (Smoothly Frames the System and its Skill Tree)
// -----------------------------------------------------------------------------
function MindMapCamera({ target }: { target: string | null }) {
  const { camera } = useThree();
  const currentLookAt = useRef(new THREE.Vector3(0, 0, 0));

  const targetCoords = useMemo(() => {
    const node = BLUEPRINTS.find((b) => b.id === target);
    if (!node) {
      // Wide Constellation View
      return {
        pos: new THREE.Vector3(0, 2.8, 7.8),
        lookAt: new THREE.Vector3(0, 0, 0),
      };
    }
    // Focused System & Skill Mind-Map View
    return {
      pos: new THREE.Vector3(node.position[0] * 0.9, 1.4, 4.6),
      lookAt: new THREE.Vector3(node.position[0], 0.2, 0),
    };
  }, [target]);

  useFrame((_, delta) => {
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCoords.pos.x, 4.2, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCoords.pos.y, 4.2, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCoords.pos.z, 4.2, delta);

    currentLookAt.current.x = THREE.MathUtils.damp(currentLookAt.current.x, targetCoords.lookAt.x, 4.5, delta);
    currentLookAt.current.y = THREE.MathUtils.damp(currentLookAt.current.y, targetCoords.lookAt.y, 4.5, delta);
    currentLookAt.current.z = THREE.MathUtils.damp(currentLookAt.current.z, targetCoords.lookAt.z, 4.5, delta);

    camera.lookAt(currentLookAt.current);
  });

  return null;
}

// -----------------------------------------------------------------------------
// Graceful Error Boundary & Fallback
// -----------------------------------------------------------------------------
class SceneBoundary extends Component<
  { target: string | null; fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function SceneFallback({
  target,
  onSelect,
}: {
  target: string | null;
  onSelect?: (id: string) => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="grid w-full max-w-lg grid-cols-3 gap-2 sm:gap-3">
        {BLUEPRINTS.map((node) => (
          <button
            key={node.id}
            type="button"
            onClick={() => onSelect?.(node.id)}
            className={`rounded-xl border p-3 text-left transition-all ${
              target === node.id
                ? "border-white/40 bg-white/10"
                : "border-white/10 bg-white/5 hover:border-white/20"
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: node.color }} />
              <p className="text-xs font-semibold text-stone-200">{node.label.split(" ")[0]}</p>
            </div>
            <p className="mt-1 text-[10px] text-stone-400">{node.badge}</p>
          </button>
        ))}
      </div>
      <p className="text-[11px] text-stone-500">2D Mind-Map Fallback</p>
    </div>
  );
}
