import { useEffect, useMemo, useRef, useState } from 'react'
import { calculateSaju, lunarToSolar, solarToLunar, type Gender } from '@fullstackfamily/manseryeok'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface ParsedDatetime {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

function parseDatetime(digits: string): ParsedDatetime | null {
  if (!/^\d{12}$/.test(digits)) return null
  return {
    year: Number(digits.slice(0, 4)),
    month: Number(digits.slice(4, 6)),
    day: Number(digits.slice(6, 8)),
    hour: Number(digits.slice(8, 10)),
    minute: Number(digits.slice(10, 12)),
  }
}

type CalendarType = 'solar' | 'lunar' | 'lunarLeap'

const CALENDAR_OPTIONS: { value: CalendarType; label: string }[] = [
  { value: 'solar', label: '양력' },
  { value: 'lunar', label: '음력' },
  { value: 'lunarLeap', label: '음력 (윤달)' },
]

const pad2 = (n: number) => String(n).padStart(2, '0')

function formatYmd(d: { year: number; month: number; day: number }): string {
  return `${d.year}/${pad2(d.month)}/${pad2(d.day)}`
}

// 시진 참고표 (라이브러리 기준: 23~01시 자시, 이후 2시간 단위)
const SIJIN_LIST = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'].map(
  (name, i) => {
    const start = (23 + i * 2) % 24
    const end = (start + 2) % 24
    return { range: `${pad2(start)}:00~${pad2(end)}:00`, name: `${name}시` }
  },
)

const CITY_OPTIONS = [
  { value: 'seoul', label: '서울/인천/경기', longitude: 127 },
  { value: 'daejeon', label: '대전/충청', longitude: 127 },
  { value: 'gwangju', label: '광주/전라', longitude: 127 },
  { value: 'busan', label: '부산/울산/경남', longitude: 129 },
  { value: 'daegu', label: '대구/경북', longitude: 129 },
  { value: 'gangwon', label: '강원', longitude: 128 },
  { value: 'jeju', label: '제주', longitude: 126 },
  { value: 'custom', label: '직접 입력 (경도)', longitude: null },
] as const

// 만 나이 계산 (생일이 지났으면 올해 - 출생연도, 안 지났으면 -1)
function calcManAge(year: number, month: number, day: number): number {
  const today = new Date()
  let age = today.getFullYear() - year
  const hadBirthday =
    today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day)
  if (!hadBirthday) age -= 1
  return age
}

// 입력 중인 숫자를 자른 위치까지만 YYYY/MM/DD HH:mm 형태로 보여준다 (예: "19730" -> "1973/0")
function formatPartial(digits: string): string {
  const parts = [
    digits.slice(0, 4),
    digits.slice(4, 6),
    digits.slice(6, 8),
    digits.slice(8, 10),
    digits.slice(10, 12),
  ]
  let text = parts[0]
  if (parts[1]) text += '/' + parts[1]
  if (parts[2]) text += '/' + parts[2]
  if (parts[3]) text += ' ' + parts[3]
  if (parts[4]) text += ':' + parts[4]
  return text
}

function App() {
  const [raw, setRaw] = useState(formatPartial('199005151430'))
  const [city, setCity] = useState<(typeof CITY_OPTIONS)[number]['value']>('seoul')
  const [customLongitude, setCustomLongitude] = useState('127')
  const [gender, setGender] = useState<Gender | ''>('')
  const [calendar, setCalendar] = useState<CalendarType>('solar')
  const datetimeInputRef = useRef<HTMLInputElement>(null)

  const longitude =
    city === 'custom'
      ? Number(customLongitude) || 127
      : (CITY_OPTIONS.find((c) => c.value === city)?.longitude ?? 127)

  const digits = raw.replace(/\D/g, '')
  const parsed = parseDatetime(digits)

  // 입력란 자체를 숫자만 추출해 YYYY/MM/DD HH:mm 형태로 다시 표시한다
  useEffect(() => {
    const el = datetimeInputRef.current
    if (el) el.setSelectionRange(el.value.length, el.value.length)
  }, [raw])

  const result = useMemo(() => {
    if (!parsed) return null
    try {
      // 입력이 음력이면 양력으로 변환하고, 양력이면 음력을 구해 둘 다 표시한다
      const { solar, lunar } =
        calendar === 'solar'
          ? solarToLunar(parsed.year, parsed.month, parsed.day)
          : lunarToSolar(parsed.year, parsed.month, parsed.day, calendar === 'lunarLeap')
      const saju = calculateSaju(solar.year, solar.month, solar.day, parsed.hour, parsed.minute, {
        longitude,
        gender: gender || undefined,
      })
      return { ...saju, solar, lunar }
    } catch (err) {
      return { error: (err as Error).message } as const
    }
  }, [parsed, calendar, longitude, gender])

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">사주팔자 계산기</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Label htmlFor="calendar" className="text-base">
              양력/음력
            </Label>
            <Select value={calendar} onValueChange={(v) => setCalendar(v as CalendarType)}>
              <SelectTrigger id="calendar" className="h-12 w-full text-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CALENDAR_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="datetime" className="text-base">
              생년월일시 ({CALENDAR_OPTIONS.find((c) => c.value === calendar)?.label}, 숫자만 순서대로 입력, 예: 197305111037)
            </Label>
            <Input
              id="datetime"
              ref={datetimeInputRef}
              inputMode="numeric"
              placeholder="1973/05/11 10:37"
              value={raw}
              onChange={(e) => setRaw(formatPartial(e.target.value.replace(/\D/g, '').slice(0, 12)))}
              className="h-20 font-mono text-4xl font-bold tracking-wide md:text-4xl"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="gender" className="text-base">
              성별
            </Label>
            <Select value={gender} onValueChange={(v) => setGender(v as Gender)}>
              <SelectTrigger id="gender" className="h-12 w-full text-xl">
                <SelectValue placeholder="선택 안 함 (대운수 계산 안 함)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="M">남자</SelectItem>
                <SelectItem value="F">여자</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="city" className="text-base">
              출생지
            </Label>
            <Select value={city} onValueChange={(v) => setCity(v as (typeof CITY_OPTIONS)[number]['value'])}>
              <SelectTrigger id="city" className="h-12 w-full text-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CITY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {city === 'custom' && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="longitude" className="text-base">
                경도
              </Label>
              <Input
                id="longitude"
                type="number"
                min={-180}
                max={180}
                value={customLongitude}
                onChange={(e) => setCustomLongitude(e.target.value)}
                className="h-12 text-xl"
              />
            </div>
          )}

          <div className="min-h-32 rounded-lg border bg-muted/30 p-4 font-mono text-xl">
            {!parsed && <p className="text-muted-foreground">12자리 숫자를 모두 입력하세요.</p>}
            {parsed && result && 'error' in result && (
              <p className="text-destructive">{result.error}</p>
            )}
            {parsed && result && !('error' in result) && (
              <div className="flex flex-col gap-1">
                <p>
                  양력: {formatYmd(result.solar)} {pad2(parsed.hour)}:{pad2(parsed.minute)}
                </p>
                <p>
                  음력: {formatYmd(result.lunar)}
                  {result.lunar.isLeapMonth && ' (윤달)'} {pad2(parsed.hour)}:{pad2(parsed.minute)}
                </p>
                <p>
                  년주: {result.yearPillar} ({result.yearPillarHanja})
                </p>
                <p>
                  월주: {result.monthPillar} ({result.monthPillarHanja})
                </p>
                <p>
                  일주: {result.dayPillar} ({result.dayPillarHanja})
                </p>
                <p>
                  시주: {result.hourPillar} ({result.hourPillarHanja})
                </p>
                {result.daeun && (
                  <p>
                    대운수: {result.daeun.daeunSu} ({result.daeun.direction}, 절기까지{' '}
                    {result.daeun.daysToSolarTerm}일)
                  </p>
                )}
                <p>만나이: {calcManAge(result.solar.year, result.solar.month, result.solar.day)}세</p>
                {result.isTimeCorrected && result.correctedTime && (
                  <details open className="text-blue-600">
                    <summary className="cursor-pointer">상세보기</summary>
                    시간 보정: {result.correctedTime.hour}시 {result.correctedTime.minute}분 (진태양시)
                  </details>
                )}
                <div className="mt-2 flex flex-col gap-1">
                  {SIJIN_LIST.map((s) => (
                    <p key={s.name}>
                      {s.range} {s.name}
                    </p>
                  ))}
                </div>
                <div className="mt-2 text-muted-foreground">
                  <p>※ 시작 시각 포함, 끝 시각 미포함 (예: 09:00~11:00 사시 = 09:00~10:59)</p>
                  <p>※ 입력 시각이 아닌 보정된 시간(진태양시) 기준</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default App
