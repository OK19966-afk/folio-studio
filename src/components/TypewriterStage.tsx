import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  FilePlus2,
  Lamp,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { EditorialDocument } from '../types/editorial';
import {
  SOUND_PACK_LIST,
  type SoundPackId,
  typewriterSound,
} from '../engine/typewriterSound';

interface TypewriterStageProps {
  value: string;
  doc: EditorialDocument;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  onChange: (next: string) => void;
  onNewBlankSheet: () => void;
  onFinishToPress: () => void;
}

const KEY_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'],
];

export const TypewriterStage: React.FC<TypewriterStageProps> = ({
  value,
  doc,
  saveStatus,
  onChange,
  onNewBlankSheet,
  onFinishToPress,
}) => {
  const [ambience, setAmbience] = useState<'lamp' | 'daylight'>('lamp');
  const [soundOn, setSoundOn] = useState(true);
  const [soundPack, setSoundPack] = useState<SoundPackId>('classic');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [striking, setStriking] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  const [isSealing, setIsSealing] = useState(false);
  const [cursorLine, setCursorLine] = useState(1);
  const [cursorCol, setCursorCol] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const isComposingRef = useRef(false);
  const strikeTimerRef = useRef<number | null>(null);
  const keyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    typewriterSound.setEnabled(soundOn);
  }, [soundOn]);

  useEffect(() => {
    typewriterSound.setPack(soundPack);
  }, [soundPack]);

  useEffect(() => {
    typewriterSound.preloadPack('classic');
    textareaRef.current?.focus();
  }, []);

  const updateCursorPosition = () => {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart || 0;
    const before = el.value.slice(0, pos);
    const lines = before.split('\n');
    setCursorLine(lines.length);
    setCursorCol(lines[lines.length - 1].length);
  };

  const triggerMechanicalStrike = (keyLabel: string, kind: 'char' | 'space' | 'return') => {
    setActiveKey(keyLabel.toUpperCase());
    if (keyTimerRef.current) window.clearTimeout(keyTimerRef.current);
    keyTimerRef.current = window.setTimeout(() => setActiveKey(null), 115);

    if (kind === 'return') {
      typewriterSound.playCarriageReturn();
      setIsReturning(true);
      window.setTimeout(() => setIsReturning(false), 260);
      return;
    }

    if (kind === 'space') {
      typewriterSound.playSpaceThump();
    } else {
      typewriterSound.playKeyStrike();
    }

    setStriking(true);
    if (strikeTimerRef.current) window.clearTimeout(strikeTimerRef.current);
    strikeTimerRef.current = window.setTimeout(() => setStriking(false), 80);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.repeat) return;

    if (e.key === 'Enter') {
      if (isComposingRef.current) {
        triggerMechanicalStrike('ENTER', 'char');
      } else {
        triggerMechanicalStrike('ENTER', 'return');
      }
    } else if (e.key === ' ' || e.key === 'Backspace') {
      triggerMechanicalStrike('SPACE', 'space');
    } else if (e.key.length === 1) {
      triggerMechanicalStrike(e.key, 'char');
    } else if (e.key === 'Process' && e.code.startsWith('Key')) {
      triggerMechanicalStrike(e.code.slice(3), 'char');
    } else if (e.key === 'Process' && e.code.startsWith('Digit')) {
      triggerMechanicalStrike(e.code.slice(5), 'char');
    }
  };

  const handleCompositionEnd = () => {
    isComposingRef.current = false;
  };

  const handleSealAndPublish = () => {
    if (isSealing) return;
    setIsSealing(true);
    typewriterSound.playSealStamp();
    window.setTimeout(() => {
      setIsSealing(false);
      onFinishToPress();
    }, 680);
  };

  // Carriage slides gently leftward as column advances (real typewriter physics!)
  const carriageOffsetPx = useMemo(() => {
    const clampedCol = Math.min(cursorCol, 42);
    return Math.round(28 - clampedCol * 1.45);
  }, [cursorCol]);

  return (
    <div className={`tw-stage ${ambience === 'lamp' ? 'tw-lamp' : 'tw-daylight'} stage-fade-in`}>
      {/* Overhead warm study lamp vignette */}
      <div className="tw-lamp-glow" aria-hidden="true" />

      {/* Top subtle floating desk controls */}
      <div className="tw-floating-bar">
        <div className="tw-meta-strip">
          <span>第 {cursorLine} 行</span>
          <span>·</span>
          <span>{doc.wordCount.toLocaleString()} 字</span>
          <span>·</span>
          <span>{saveStatus === 'saving' ? '落墨保存中…' : '已自动存档'}</span>
        </div>

        <div className="tw-controls-strip">
          <button
            className="tw-chip-btn"
            onClick={() => setAmbience((a) => (a === 'lamp' ? 'daylight' : 'lamp'))}
            title="切换书房光线（暖灯 / 日光）"
          >
            {ambience === 'lamp' ? <Sun size={12} /> : <Lamp size={12} />}
            {ambience === 'lamp' ? '日光案头' : '暖灯书房'}
          </button>
          <button
            className="tw-chip-btn"
            onClick={() => setSoundOn((s) => !s)}
            title="切换机械打字机真实采样音效"
          >
            {soundOn ? <Volume2 size={12} /> : <VolumeX size={12} />}
            {soundOn ? '机械音：开' : '静音'}
          </button>
          {soundOn && (
            <button
              className="tw-chip-btn"
              onClick={() => {
                const idx = SOUND_PACK_LIST.findIndex((p) => p.id === soundPack);
                const next = SOUND_PACK_LIST[(idx + 1) % SOUND_PACK_LIST.length];
                setSoundPack(next.id);
                typewriterSound.setPack(next.id);
                typewriterSound.playKeyStrike();
              }}
              title="点击切换真实录制的打字机音色"
            >
              音色：{SOUND_PACK_LIST.find((p) => p.id === soundPack)?.label}
            </button>
          )}
          <button
            className="tw-chip-btn"
            onClick={() => {
              typewriterSound.playCarriageReturn();
              onNewBlankSheet();
              textareaRef.current?.focus();
            }}
            title="换一张全新空白稿纸"
          >
            <FilePlus2 size={12} />
            换一张纸
          </button>
          <button
            className="tw-chip-btn tw-chip-primary"
            onClick={handleSealAndPublish}
          >
            盖印出纸 · 排印成刊
            <ArrowRight size={12} />
          </button>
        </div>
      </div>

      {/* Main tactile desk assembly: Rising Paper + Mechanical Platen + Keyboard */}
      <div className="tw-desk-assembly">
        {/* Moving Carriage & Rising Manuscript Sheet */}
        <div
          className={`tw-carriage-unit ${isReturning ? 'returning' : ''} ${isSealing ? 'sealing' : ''}`}
          style={{ transform: `translateX(${carriageOffsetPx}px)` }}
        >
          <div className={`tw-paper-sheet ${striking ? 'paper-pulse' : ''}`}>
            <div className="tw-paper-head">
              <span className="tw-paper-folio">FOLIO 素刊 · MANUSCRIPT</span>
              <span className="tw-paper-date">{doc.date}</span>
            </div>

            <textarea
              ref={textareaRef}
              className="tw-paper-textarea"
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                updateCursorPosition();
              }}
              onClick={updateCursorPosition}
              onKeyUp={updateCursorPosition}
              onKeyDown={handleKeyDown}
              onCompositionStart={() => {
                isComposingRef.current = true;
              }}
              onCompositionEnd={handleCompositionEnd}
              placeholder="纸已装妥，请直接开始敲字……&#10;&#10;第一行可写文章标题，敲击 Enter 换行将伴随清脆机械铃声。写完后点击右上角「盖印出纸」，即可一键排印为杂志特稿。"
              spellCheck={false}
            />

            {/* Editorial vermilion wax/ink seal stamped on finish */}
            <div className={`tw-editorial-seal ${isSealing ? 'stamped' : ''}`}>
              <div className="tw-seal-ring">
                <span>素刊</span>
                <span className="tw-seal-sub">校印</span>
              </div>
            </div>
          </div>

          {/* Paper bail & ruler bar over platen */}
          <div className="tw-platen-assembly">
            <div className="tw-platen-knob left" />
            <div className="tw-platen-roller">
              <div className="tw-paper-bail">
                <span className="tw-bail-wheel" />
                <span className="tw-bail-wheel" />
              </div>
              <div className={`tw-typebar-guide ${striking ? 'strike' : ''}`} />
            </div>
            <div className="tw-platen-knob right" />
          </div>
        </div>

        {/* Mechanical Typewriter Chassis & Keybed */}
        <div className="tw-chassis">
          <div className="tw-chassis-crest">
            <span className="tw-chassis-brand">FOLIO · LETTERA</span>
            <span className="tw-chassis-accent-bar" />
          </div>

          <div className="tw-keybed">
            {KEY_ROWS.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className="tw-key-row"
                style={{ paddingLeft: rowIdx * 10 }}
              >
                {row.map((k) => {
                  const pressed = activeKey === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      tabIndex={-1}
                      className={`tw-keycap ${pressed ? 'pressed' : ''}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        triggerMechanicalStrike(k, 'char');
                        textareaRef.current?.focus();
                      }}
                    >
                      <span>{k}</span>
                    </button>
                  );
                })}
              </div>
            ))}
            <div className="tw-key-row tw-space-row">
              <button
                type="button"
                tabIndex={-1}
                className={`tw-spacebar ${activeKey === 'SPACE' ? 'pressed' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  triggerMechanicalStrike('SPACE', 'space');
                  textareaRef.current?.focus();
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Subtle wooden/linen desk surface ledge */}
      <div className="tw-desk-surface" aria-hidden="true" />
    </div>
  );
};
