import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock3,
  Globe2,
  LayoutDashboard,
  MapPin,
  Menu,
  Plus,
  Radio,
  Search,
  Shield,
  Sparkles,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import {
  initialMatches,
  players as initialPlayers,
  teams as initialTeams,
} from './data/mockData'
import {
  API_ENABLED,
  createMatch,
  fetchMatches,
  fetchPlayers,
  fetchTeams,
  updateMatch,
} from './lib/api'
import './App.css'

const navigation = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'matches', label: 'Matches', icon: Radio },
  { id: 'teams', label: 'Teams', icon: Shield },
  { id: 'players', label: 'Players', icon: Users },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
]

const formatDate = (date) =>
  new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(date))

const oversToNumber = (overs) => {
  const [wholeOvers, balls = '0'] = String(overs).split('.')
  return Number(wholeOvers) + Number(balls) / 6
}

const TODAY_LABEL = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})
  .format(new Date())
  .toUpperCase()
const TODAY_BUTTON_LABEL = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
}).format(new Date())
const today = new Date()
const TODAY_KEY = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

const TEAM_CODES = {
  India: 'IND',
  Australia: 'AUS',
  'South Africa': 'SA',
  England: 'ENG',
  'New Zealand': 'NZ',
  Pakistan: 'PAK',
  Bangladesh: 'BAN',
  'Sri Lanka': 'SL',
  'Mumbai Indians': 'MI',
  'Chennai Super Kings': 'CSK',
  'West Indies': 'WI',
  Afghanistan: 'AFG',
}

const getInitials = (name) =>
  TEAM_CODES[name] ||
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 3)
    .toUpperCase()

function App() {
  const [activePage, setActivePage] = useState('overview')
  const [matchFilter, setMatchFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [matches, setMatches] = useState(initialMatches)
  const [teams, setTeams] = useState(initialTeams)
  const [players, setPlayers] = useState(initialPlayers)
  const [selectedMatch, setSelectedMatch] = useState(null)
  const [editingScore, setEditingScore] = useState(false)
  const [showMatchForm, setShowMatchForm] = useState(false)
  const [toast, setToast] = useState('')
  const [apiError, setApiError] = useState('')
  const [adminKey, setAdminKey] = useState(
    () => window.sessionStorage.getItem('cricketpulse-admin-key') || '',
  )
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const searchInput = useRef(null)

  useEffect(() => {
    if (!API_ENABLED) return

    Promise.all([fetchMatches(), fetchTeams(), fetchPlayers()])
      .then(([matchData, teamData, playerData]) => {
        setMatches(matchData)
        setTeams(teamData)
        setPlayers(playerData)
      })
      .catch((error) => {
        setApiError(
          `Could not connect to the CricketPulse API. Showing demo data instead. ${error.message}`,
        )
      })
  }, [])

  useEffect(() => {
    function handleSearchShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInput.current?.focus()
      }
    }

    window.addEventListener('keydown', handleSearchShortcut)
    return () => window.removeEventListener('keydown', handleSearchShortcut)
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const query = search.trim().toLowerCase()
  const filteredMatches = useMemo(() => {
    return matches.filter((match) => {
      const statusMatches =
        matchFilter === 'All' ||
        match.status.toLowerCase() === matchFilter.toLowerCase()
      const queryMatches =
        !query ||
        `${match.homeTeam} ${match.awayTeam} ${match.tournament} ${match.venue}`
          .toLowerCase()
          .includes(query)
      return statusMatches && queryMatches
    })
  }, [matches, matchFilter, query])
  const filteredTeams = useMemo(
    () =>
      teams.filter((team) =>
        `${team.name} ${team.shortName} ${team.region}`
          .toLowerCase()
          .includes(query),
      ),
    [teams, query],
  )
  const filteredPlayers = useMemo(
    () =>
      players.filter((player) =>
        `${player.name} ${player.team} ${player.role}`
          .toLowerCase()
          .includes(query),
      ),
    [players, query],
  )
  const liveMatch = matches.find((match) => match.status === 'Live')

  function navigate(page) {
    setActivePage(page)
    setMobileNavOpen(false)
    setSearchOpen(false)
  }

  async function saveMatch(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const newMatch = {
      id: `match-${Date.now()}`,
      homeTeam: formData.get('homeTeam').trim(),
      awayTeam: formData.get('awayTeam').trim(),
      tournament: formData.get('tournament').trim() || 'International Friendly',
      venue: formData.get('venue').trim(),
      date: formData.get('date'),
      time: formData.get('time') || '14:00',
      format: formData.get('format'),
      status: 'Upcoming',
      homeScore: '',
      awayScore: '',
    }

    try {
      const savedMatch = API_ENABLED
        ? await createMatch(newMatch, adminKey)
        : newMatch
      setMatches((current) => [savedMatch, ...current])
      setShowMatchForm(false)
      setToast('Match added to the schedule')
    } catch (error) {
      setToast(error.message)
    }
  }

  async function saveScore(event) {
    event.preventDefault()
    if (!selectedMatch) return
    const formData = new FormData(event.currentTarget)
    const patch = {
      homeScore: formData.get('homeScore').trim(),
      awayScore: formData.get('awayScore').trim(),
      status: formData.get('status'),
      overs: formData.get('overs').trim(),
    }
    if (
      patch.homeScore !== selectedMatch.homeScore ||
      patch.awayScore !== selectedMatch.awayScore
    ) {
      patch.scorecard = []
    }

    try {
      const updatedMatch = API_ENABLED
        ? await updateMatch(selectedMatch.id, patch, adminKey)
        : { ...selectedMatch, ...patch }
      setMatches((current) =>
        current.map((match) =>
          match.id === selectedMatch.id ? updatedMatch : match,
        ),
      )
      setSelectedMatch(null)
      setEditingScore(false)
      setToast('Match information updated')
    } catch (error) {
      setToast(error.message)
    }
  }

  function saveAdminKey(event) {
    event.preventDefault()
    window.sessionStorage.setItem('cricketpulse-admin-key', adminKey)
    setToast('Admin key saved for this browser session')
  }

  const searchResults =
    query && activePage === 'overview'
      ? {
          matches: matches
            .filter((match) =>
              `${match.homeTeam} ${match.awayTeam} ${match.tournament}`
                .toLowerCase()
                .includes(query),
            )
            .slice(0, 2),
          players: filteredPlayers.slice(0, 3),
          teams: filteredTeams.slice(0, 2),
        }
      : null

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <a
          className="brand"
          href="#overview"
          onClick={(event) => {
            event.preventDefault()
            navigate('overview')
          }}
        >
          <span className="brand-mark">
            <Activity size={21} strokeWidth={2.8} />
          </span>
          <span>
            <strong>cricket<span>pulse</span></strong>
            <small>THE GAME, IN NUMBERS</small>
          </span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              className={`nav-link ${activePage === id ? 'active' : ''}`}
              key={id}
              onClick={() => navigate(id)}
              type="button"
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === 'matches' && (
                <span className="nav-count">{matches.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-label competition-label">COMPETITIONS</div>
        <button
          className="competition-link"
          onClick={() => {
            setSearch('IPL')
            navigate('matches')
          }}
          type="button"
        >
          <span className="competition-dot orange-dot" />
          Indian Premier League
          <ChevronRight size={15} />
        </button>
        <button
          className="competition-link"
          onClick={() => {
            setSearch('World')
            navigate('matches')
          }}
          type="button"
        >
          <span className="competition-dot blue-dot" />
          World Test Championship
          <ChevronRight size={15} />
        </button>

        <div className="sidebar-spacer" />
        <div className="sidebar-live">
          <div className="sidebar-live-heading">
            <span className="live-dot" /> LIVE RIGHT NOW
          </div>
          {liveMatch ? (
            <button
              className="sidebar-live-match"
              onClick={() => setSelectedMatch(liveMatch)}
              type="button"
            >
              <strong>{liveMatch.homeTeam} <span>vs</span> {liveMatch.awayTeam}</strong>
              <span>{liveMatch.homeScore} · {liveMatch.awayScore}</span>
            </button>
          ) : (
            <p className="sidebar-live-empty">No matches in progress</p>
          )}
        </div>
        <button
          className={`nav-link admin-nav ${activePage === 'admin' ? 'active' : ''}`}
          onClick={() => navigate('admin')}
          type="button"
        >
          <Shield size={18} />
          <span>Admin studio</span>
          <span className="admin-pill">ADMIN</span>
        </button>

        <div className="sidebar-profile">
          <div className="profile-avatar">AS</div>
          <span className="profile-info">
            <strong>Arjun Sharma</strong>
            <small>Cricket enthusiast</small>
          </span>
          <ChevronDown size={16} />
        </div>
      </aside>

      {mobileNavOpen && (
        <button
          aria-label="Close navigation"
          className="nav-scrim"
          onClick={() => setMobileNavOpen(false)}
          type="button"
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            aria-label="Open navigation"
            className="mobile-menu icon-button"
            onClick={() => setMobileNavOpen(true)}
            type="button"
          >
            <Menu size={21} />
          </button>
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{navigation.find((item) => item.id === activePage)?.label || 'Admin studio'}</strong>
          </div>
          <div className="topbar-actions">
            <div className={`search-box ${searchOpen ? 'search-active' : ''}`}>
              <Search size={17} />
              <input
                aria-label="Search matches, teams, and players"
                ref={searchInput}
                onBlur={() => window.setTimeout(() => setSearchOpen(false), 140)}
                onChange={(event) => setSearch(event.target.value)}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && search.trim()) {
                    navigate('matches')
                  }
                }}
                placeholder="Search anything..."
                value={search}
              />
              <kbd>Ctrl K</kbd>
              {searchOpen && searchResults && (
                <div className="search-results">
                  {searchResults.matches.length > 0 && (
                    <div className="search-result-group">
                      <span>MATCHES</span>
                      {searchResults.matches.map((match) => (
                        <button
                          key={match.id}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setSelectedMatch(match)
                            setSearchOpen(false)
                          }}
                          type="button"
                        >
                          <Radio size={15} />
                          {match.homeTeam} vs {match.awayTeam}
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.players.length > 0 && (
                    <div className="search-result-group">
                      <span>PLAYERS</span>
                      {searchResults.players.map((player) => (
                        <button
                          key={player.id}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            navigate('players')
                          }}
                          type="button"
                        >
                          <Users size={15} />
                          {player.name} · {player.team}
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.teams.length > 0 && (
                    <div className="search-result-group">
                      <span>TEAMS</span>
                      {searchResults.teams.map((team) => (
                        <button
                          key={team.shortName}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => navigate('teams')}
                          type="button"
                        >
                          <Shield size={15} />
                          {team.name}
                        </button>
                      ))}
                    </div>
                  )}
                  {!searchResults.matches.length &&
                    !searchResults.players.length &&
                    !searchResults.teams.length && (
                      <p className="search-empty">No matches found. Try a team or player name.</p>
                    )}
                </div>
              )}
            </div>
            <button
              aria-label="Notifications"
              className="icon-button notification-button"
              onClick={() => setToast('You’re all caught up')}
              type="button"
            >
              <Bell size={18} />
              <span />
            </button>
            <div className="topbar-divider" />
            <div className="topbar-profile">
              <div className="profile-avatar small-avatar">AS</div>
              <span>Arjun</span>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="page-content">
          {apiError && <div className="api-notice">{apiError}</div>}
          {activePage === 'overview' && (
            <Overview
              matches={matches}
              liveMatch={liveMatch}
              onOpenMatch={setSelectedMatch}
              onNavigate={navigate}
              players={players}
              teams={teams}
            />
          )}
          {activePage === 'matches' && (
            <MatchesPage
              filter={matchFilter}
              matches={filteredMatches}
              onFilterChange={setMatchFilter}
              onOpenMatch={setSelectedMatch}
              onAddMatch={() => setShowMatchForm(true)}
              query={query}
            />
          )}
          {activePage === 'teams' && (
            <TeamsPage teams={filteredTeams} query={query} />
          )}
          {activePage === 'players' && (
            <PlayersPage players={filteredPlayers} query={query} />
          )}
          {activePage === 'insights' && (
            <InsightsPage matches={matches} players={players} teams={teams} />
          )}
          {activePage === 'admin' && (
            <AdminPage
              apiEnabled={API_ENABLED}
              adminKey={adminKey}
              matches={matches}
              onAdminKeyChange={setAdminKey}
              onEditMatch={(match) => {
                setSelectedMatch(match)
                setEditingScore(true)
              }}
              onSaveAdminKey={saveAdminKey}
              onCreateMatch={() => setShowMatchForm(true)}
            />
          )}
        </div>
      </main>

      {selectedMatch && (
        <MatchDialog
          editMode={editingScore}
          match={selectedMatch}
          onClose={() => {
            setSelectedMatch(null)
            setEditingScore(false)
          }}
          onEdit={() => setEditingScore(true)}
          onSave={saveScore}
        />
      )}
      {showMatchForm && (
        <MatchFormDialog
          onClose={() => setShowMatchForm(false)}
          onSave={saveMatch}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <span className="toast-check">✓</span>
          {toast}
        </div>
      )}
    </div>
  )
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  )
}

function Overview({ matches, liveMatch, onOpenMatch, onNavigate, players, teams }) {
  const upcomingToday = matches.filter(
    (match) => match.status === 'Upcoming' && match.date === TODAY_KEY,
  ).length
  const upcoming = matches
    .filter((match) => match.status === 'Upcoming')
    .slice(0, 3)
  const leadingPlayer = players[0]

  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> {TODAY_LABEL}
            <span className={`demo-source ${API_ENABLED ? 'api-source' : ''}`}>
              {API_ENABLED ? 'API CONNECTED' : 'DEMO DATA'}
            </span>
          </div>
          <h1>Good morning, Arjun <span className="wave">✦</span></h1>
          <p>Here’s what’s happening across the cricketing world today.</p>
        </div>
        <button
          className="button button-outline date-button"
          onClick={() => onNavigate('matches')}
          type="button"
        >
          <CalendarDays size={16} />
          Today, {TODAY_BUTTON_LABEL}
          <ChevronDown size={15} />
        </button>
      </div>

      <section aria-label="Season overview" className="stat-grid">
        <StatCard
          icon={Radio}
          iconClass="stat-icon-green"
          label="LIVE MATCHES"
          value={matches.filter((match) => match.status === 'Live').length.toString().padStart(2, '0')}
          note={<><span className="status-live"><span className="live-dot" /> LIVE NOW</span></>}
        />
        <StatCard
          icon={CalendarDays}
          iconClass="stat-icon-blue"
          label="UPCOMING TODAY"
          value={String(upcomingToday).padStart(2, '0')}
          note={upcomingToday === 1 ? 'fixture scheduled today' : 'fixtures scheduled today'}
        />
        <StatCard
          icon={Trophy}
          iconClass="stat-icon-orange"
          label="TEAMS TRACKED"
          value={teams.length.toString().padStart(2, '0')}
          note={<><span className="note-muted">Across</span> 4 competitions</>}
        />
        <StatCard
          icon={Target}
          iconClass="stat-icon-purple"
          label="PLAYER OF THE WEEK"
          value={leadingPlayer ? leadingPlayer.name : '—'}
          compact
          note={<><span className="note-arrow"><ArrowUpRight size={13} /> {leadingPlayer?.runs} runs</span> this season</>}
        />
      </section>

      <div className="section-title-row">
        <div>
          <h2>Today’s spotlight</h2>
          <p>The match everyone’s talking about</p>
        </div>
        <button className="text-button" onClick={() => onNavigate('matches')} type="button">
          All matches <ArrowRight size={15} />
        </button>
      </div>

      {liveMatch ? (
        <FeaturedMatch match={liveMatch} onClick={() => onOpenMatch(liveMatch)} />
      ) : (
        <div className="empty-feature">
          <div className="empty-feature-icon"><Radio size={23} /></div>
          <div><strong>No live matches right now</strong><span>Check the schedule for upcoming fixtures.</span></div>
          <button className="text-button" onClick={() => onNavigate('matches')} type="button">View schedule <ArrowRight size={15} /></button>
        </div>
      )}

      <div className="overview-lower-grid">
        <section className="panel upcoming-panel">
          <div className="panel-heading">
            <div>
              <h2>Coming up</h2>
              <p>Next matches on the calendar</p>
            </div>
            <button className="round-arrow" aria-label="View all matches" onClick={() => onNavigate('matches')} type="button"><ArrowRight size={17} /></button>
          </div>
          <div className="upcoming-list">
            {upcoming.map((match) => (
              <button
                className="upcoming-row"
                key={match.id}
                onClick={() => onOpenMatch(match)}
                type="button"
              >
                <div className="date-tile">
                  <strong>{new Date(match.date).getDate()}</strong>
                  <span>{new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(match.date)).toUpperCase()}</span>
                </div>
                <div className="upcoming-main">
                  <strong>{match.homeTeam} <span>vs</span> {match.awayTeam}</strong>
                  <span>{match.tournament} · {match.format}</span>
                </div>
                <span className="upcoming-time">{match.time}</span>
                <ChevronRight size={16} />
              </button>
            ))}
            {!upcoming.length && <div className="empty-inline">No upcoming matches scheduled.</div>}
          </div>
        </section>
        <section className="panel player-spotlight">
          <div className="panel-heading">
            <div>
              <h2>Player spotlight</h2>
              <p>In-form this season</p>
            </div>
            <span className="spotlight-badge"><Sparkles size={13} /> HOT</span>
          </div>
          {leadingPlayer && (
            <div className="spotlight-content">
              <div className="player-avatar spotlight-avatar">{getInitials(leadingPlayer.name)}</div>
              <div className="spotlight-player-name">
                <strong>{leadingPlayer.name}</strong>
                <span>{leadingPlayer.role} · {leadingPlayer.team}</span>
              </div>
              <div className="spotlight-stats">
                <div><strong>{leadingPlayer.runs}</strong><span>RUNS</span></div>
                <div><strong>{leadingPlayer.average}</strong><span>AVERAGE</span></div>
                <div><strong>{leadingPlayer.strikeRate}</strong><span>STRIKE RATE</span></div>
              </div>
              <div className="form-row">
                <span>Recent form</span>
                <span className="form-values">{leadingPlayer.form.map((value, index) => <i className={value === 'W' ? 'form-wicket' : ''} key={`${value}-${index}`}>{value}</i>)}</span>
              </div>
            </div>
          )}
        </section>
      </div>
      <section className="season-banner">
        <div className="season-banner-icon"><Globe2 size={20} /></div>
        <div>
          <strong>Stay ahead of every match</strong>
          <span>Explore team rankings, player records, and season insights.</span>
        </div>
        <button onClick={() => onNavigate('insights')} type="button">Explore insights <ArrowRight size={15} /></button>
      </section>
    </>
  )
}

function StatCard({ icon: Icon, iconClass, label, value, note, compact }) {
  return (
    <div className={`stat-card ${compact ? 'compact-stat' : ''}`}>
      <div className={`stat-icon ${iconClass}`}><Icon size={17} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </div>
  )
}

function FeaturedMatch({ match, onClick }) {
  return (
    <button className="featured-match" onClick={onClick} type="button">
      <div className="featured-topline">
        <span className="live-tag"><span className="live-dot" /> LIVE</span>
        <span className="featured-tournament">{match.tournament}</span>
        <span className="featured-format">{match.format}</span>
      </div>
      <div className="featured-body">
        <div className="featured-team">
          <div className="team-monogram monogram-light">{getInitials(match.homeTeam)}</div>
          <span className="featured-team-name">{match.homeTeam}</span>
          <strong>{match.homeScore || 'Yet to bat'}</strong>
          <small>{match.overs ? `(${match.overs} overs)` : 'Batting'}</small>
        </div>
        <div className="featured-center">
          <span className="versus-label">THE ACTION IS LIVE</span>
          <div className="versus">VS</div>
          <span className="featured-venue"><MapPin size={13} /> {match.venue}</span>
        </div>
        <div className="featured-team away-team">
          <div className="team-monogram monogram-light">{getInitials(match.awayTeam)}</div>
          <span className="featured-team-name">{match.awayTeam}</span>
          <strong>{match.awayScore || 'Yet to bat'}</strong>
          <small>{match.awayOvers ? `(${match.awayOvers} overs)` : 'Bowling'}</small>
        </div>
      </div>
      <div className="featured-footer">
        <span><span className="ticker-dot" /> {match.matchNote || '3rd ODI · Day match'}</span>
        <span className="featured-watch">View scorecard <ArrowRight size={15} /></span>
      </div>
      <div className="featured-decoration decoration-one" />
      <div className="featured-decoration decoration-two" />
    </button>
  )
}

function MatchesPage({ filter, matches, onFilterChange, onOpenMatch, onAddMatch, query }) {
  const filters = ['All', 'Live', 'Upcoming', 'Completed']
  return (
    <>
      <PageHeading
        action={<button className="button button-primary" onClick={onAddMatch} type="button"><Plus size={17} /> Add match</button>}
        description="Every fixture, live score, and result in one place."
        eyebrow="THE FIXTURES"
        title="Matches"
      />
      <div className="match-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter matches">
          {filters.map((item) => (
            <button
              aria-selected={filter === item}
              className={filter === item ? 'selected' : ''}
              key={item}
              onClick={() => onFilterChange(item)}
              role="tab"
              type="button"
            >
              {item}
              {item === 'Live' && <span className="filter-live-dot" />}
            </button>
          ))}
        </div>
        <button className="button button-outline filter-button" onClick={() => onFilterChange('All')} type="button"><CalendarDays size={16} /> All dates</button>
      </div>
      {query && <div className="results-caption">Showing results for <strong>“{query}”</strong></div>}
      <div className="match-list">
        {matches.map((match) => (
          <MatchRow key={match.id} match={match} onClick={() => onOpenMatch(match)} />
        ))}
        {!matches.length && (
          <div className="empty-state">
            <div className="empty-feature-icon"><Search size={22} /></div>
            <h3>No matches found</h3>
            <p>Try changing your filters or searching for another team.</p>
          </div>
        )}
      </div>
    </>
  )
}

function MatchRow({ match, onClick }) {
  const live = match.status === 'Live'
  return (
    <button className={`match-card ${live ? 'match-card-live' : ''}`} onClick={onClick} type="button">
      <div className="match-card-top">
        <span className={`match-status status-${match.status.toLowerCase()}`}>
          {live && <span className="live-dot" />}
          {match.status}
        </span>
        <span className="match-tournament">{match.tournament}</span>
        <span className="match-format">{match.format}</span>
      </div>
      <div className="match-card-content">
        <div className="match-side">
          <div className="team-monogram">{getInitials(match.homeTeam)}</div>
          <strong>{match.homeTeam}</strong>
          <span>{match.homeScore || '—'}</span>
        </div>
        <div className="match-middle">
          {live ? (
            <><span className="match-live-info">IN PROGRESS</span><strong>vs</strong><span>{match.overs ? `${match.overs} overs` : 'Live now'}</span></>
          ) : match.status === 'Completed' ? (
            <><span className="match-result">FULL TIME</span><strong>vs</strong><span className="result-text">{match.result || 'Match completed'}</span></>
          ) : (
            <><span className="match-date">{formatDate(match.date)}</span><strong>vs</strong><span>{match.time}</span></>
          )}
        </div>
        <div className="match-side match-side-away">
          <span>{match.awayScore || '—'}</span>
          <strong>{match.awayTeam}</strong>
          <div className="team-monogram">{getInitials(match.awayTeam)}</div>
        </div>
      </div>
      <div className="match-card-footer">
        <span><MapPin size={13} /> {match.venue}</span>
        <span className="match-detail-link">Scorecard <ArrowRight size={14} /></span>
      </div>
    </button>
  )
}

function TeamsPage({ teams, query }) {
  return (
    <>
      <PageHeading
        description="Rankings, form, and records for the teams you follow."
        eyebrow="ON THE BOARD"
        title="Team rankings"
      />
      <div className="ranking-card">
        <div className="ranking-header"><span>RANK</span><span>TEAM</span><span>PLAYED</span><span>WON</span><span>POINTS</span><span>FORM</span></div>
        {teams.map((team, index) => (
          <div className="ranking-row" key={team.shortName}>
            <strong className="ranking-position">{String(index + 1).padStart(2, '0')}</strong>
            <div className="ranking-team"><div className="team-monogram">{team.shortName}</div><span><strong>{team.name}</strong><small>{team.region}</small></span></div>
            <span className="ranking-number">{team.played}</span>
            <span className="ranking-number">{team.won}</span>
            <strong className="ranking-points">{team.points}</strong>
            <div className="ranking-form">{team.form.map((result, formIndex) => <i className={`form-result form-${result.toLowerCase()}`} key={`${result}-${formIndex}`}>{result}</i>)}</div>
          </div>
        ))}
        {!teams.length && <div className="empty-state"><h3>No teams found</h3><p>Try a different search.</p></div>}
      </div>
      {query && <div className="results-caption">Showing teams matching <strong>“{query}”</strong></div>}
      <div className="teams-note"><Trophy size={17} /><span>Rankings updated after each completed match</span><span>Last updated today</span></div>
    </>
  )
}

function PlayersPage({ players, query }) {
  return (
    <>
      <PageHeading
        description="Discover the form, stats, and stories behind the players."
        eyebrow="PLAYER INDEX"
        title="Players"
      />
      {query && <div className="results-caption">Showing players matching <strong>“{query}”</strong></div>}
      <div className="player-grid">
        {players.map((player, index) => (
          <article className="player-card" key={player.id}>
            <div className="player-card-top">
              <div className={`player-avatar player-avatar-${index % 4}`}>{getInitials(player.name)}</div>
              <span className="player-ranking">#{String(index + 1).padStart(2, '0')}</span>
            </div>
            <div className="player-card-info">
              <span className="player-team-label">{player.team} · {player.role}</span>
              <h3>{player.name}</h3>
              <p>{player.country}</p>
            </div>
            <div className="player-stats-grid">
              <div><strong>{player.runs}</strong><span>RUNS</span></div>
              <div><strong>{player.average}</strong><span>AVERAGE</span></div>
              <div><strong>{player.strikeRate}</strong><span>STRIKE RATE</span></div>
            </div>
            <div className="player-form">
              <span>LAST 5</span>
              <div>{player.form.map((result, formIndex) => <i className={result === 'W' ? 'form-wicket' : ''} key={`${result}-${formIndex}`}>{result}</i>)}</div>
            </div>
          </article>
        ))}
        {!players.length && <div className="empty-state"><h3>No players found</h3><p>Try a different player or team.</p></div>}
      </div>
    </>
  )
}

function InsightsPage({ matches, players, teams }) {
  const wins = teams.reduce((sum, team) => sum + team.won, 0)
  return (
    <>
      <PageHeading
        description="A closer look at the numbers shaping the season."
        eyebrow="THE BIG PICTURE"
        title="Season insights"
      />
      <div className="insights-summary">
        <div className="insight-stat"><span className="stat-icon stat-icon-green"><Trophy size={17} /></span><small>TEAM WINS</small><strong>{wins}</strong><span>Across ranked teams</span></div>
        <div className="insight-stat"><span className="stat-icon stat-icon-blue"><Activity size={17} /></span><small>FIXTURES TRACKED</small><strong>{matches.length}</strong><span>This season</span></div>
        <div className="insight-stat"><span className="stat-icon stat-icon-purple"><Users size={17} /></span><small>PLAYERS IN FORM</small><strong>{players.length}</strong><span>Players on our radar</span></div>
      </div>
      <div className="insights-grid">
        <section className="panel trend-panel">
          <div className="panel-heading"><div><h2>Run rate trends</h2><p>Average runs per over · last 8 innings</p></div><span className="trend-period">THIS SEASON <ChevronDown size={14} /></span></div>
          <div className="chart-legend"><span><i className="legend-dot green-dot" /> Runs scored</span><span><i className="legend-dot pale-dot" /> Season average</span></div>
          <div className="chart-area">
            <div className="chart-y-labels"><span>12</span><span>9</span><span>6</span><span>3</span><span>0</span></div>
            <svg aria-label="Run rate trend chart" className="trend-chart" role="img" viewBox="0 0 640 220" preserveAspectRatio="none">
              <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#388b69" stopOpacity=".22" /><stop offset="100%" stopColor="#388b69" stopOpacity="0" /></linearGradient></defs>
              <path className="chart-grid-line" d="M0 22H640 M0 66H640 M0 110H640 M0 154H640 M0 198H640" />
              <path d="M0 150 C32 130 45 140 80 114 S132 82 160 102 S205 131 240 86 S292 59 320 78 S370 110 400 70 S452 36 480 62 S528 98 560 55 S605 34 640 22 L640 210 L0 210Z" fill="url(#chartFill)" />
              <path className="chart-line" d="M0 150 C32 130 45 140 80 114 S132 82 160 102 S205 131 240 86 S292 59 320 78 S370 110 400 70 S452 36 480 62 S528 98 560 55 S605 34 640 22" />
              <path className="average-line" d="M0 108H640" />
              <circle cx="640" cy="22" r="5" className="chart-point" />
            </svg>
            <div className="chart-x-labels"><span>APR 28</span><span>MAY 02</span><span>MAY 08</span><span>MAY 14</span><span>MAY 20</span></div>
          </div>
          <div className="chart-footer"><span><ArrowUpRight size={14} /> <strong>+12.8%</strong> vs previous period</span><span>Data from {matches.length} matches</span></div>
        </section>
        <section className="panel top-performers">
          <div className="panel-heading"><div><h2>Top performers</h2><p>Most runs this season</p></div><span className="mini-period">RUNS</span></div>
          {players.slice(0, 4).map((player, index) => (
            <div className="performer-row" key={player.id}>
              <span className="performer-position">{String(index + 1).padStart(2, '0')}</span>
              <div className={`player-avatar performer-avatar player-avatar-${index % 4}`}>{getInitials(player.name)}</div>
              <div className="performer-info"><strong>{player.name}</strong><span>{player.team}</span></div>
              <strong className="performer-score">{player.runs}</strong>
            </div>
          ))}
        </section>
      </div>
      <section className="insight-callout"><span><Sparkles size={18} /></span><div><strong>Numbers tell a story.</strong><p>Player stats and team rankings are refreshed as soon as the final ball is bowled.</p></div></section>
    </>
  )
}

function AdminPage({ apiEnabled, adminKey, matches, onAdminKeyChange, onEditMatch, onSaveAdminKey, onCreateMatch }) {
  return (
    <>
      <PageHeading
        action={<button className="button button-primary" onClick={onCreateMatch} type="button"><Plus size={17} /> Add match</button>}
        description="Manage fixtures and keep score information up to date."
        eyebrow="CONTROL ROOM"
        title="Admin studio"
      />
      <div className="admin-notice"><Shield size={18} /><div><strong>{apiEnabled ? 'Connected to CricketPulse API' : 'Prototype mode is on'}</strong><span>{apiEnabled ? 'Changes will be saved to the configured backend.' : 'Changes are saved in memory for this demo. Connect the optional backend for MongoDB persistence.'}</span></div><span className={`connection-indicator ${apiEnabled ? 'connected' : ''}`} /></div>
      {apiEnabled && (
        <form className="admin-key-panel" onSubmit={onSaveAdminKey}>
          <div><strong>Admin access key</strong><span>Used only for protected match updates and held in this browser session.</span></div>
          <input aria-label="Admin access key" onChange={(event) => onAdminKeyChange(event.target.value)} placeholder="Enter your admin key" type="password" value={adminKey} />
          <button className="button button-outline" type="submit">Save key</button>
        </form>
      )}
      <div className="admin-section-heading"><div><h2>Match management</h2><p>{matches.length} scheduled matches</p></div><span className="admin-tip">Select a match to update its score or status</span></div>
      <div className="admin-match-list">
        {matches.map((match) => (
          <div className="admin-match-row" key={match.id}>
            <div className={`admin-status status-${match.status.toLowerCase()}`}>{match.status === 'Live' && <span className="live-dot" />}{match.status}</div>
            <div className="admin-match-title"><strong>{match.homeTeam} <span>vs</span> {match.awayTeam}</strong><small>{match.tournament} · {formatDate(match.date)} · {match.time}</small></div>
            <div className="admin-match-score">{match.homeScore || '—'} <span>·</span> {match.awayScore || '—'}</div>
            <button aria-label={`Edit ${match.homeTeam} vs ${match.awayTeam}`} className="button button-outline edit-match-button" onClick={() => onEditMatch({ ...match, editMode: true })} type="button">Update</button>
          </div>
        ))}
      </div>
      <p className="admin-footnote"><Shield size={15} /> Admin tools are intended for authorized match editors. Never expose a production admin secret in frontend build settings.</p>
    </>
  )
}

function MatchDialog({ editMode, match, onClose, onEdit, onSave }) {
  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose()
  }

  return (
    <div className="modal-backdrop" onMouseDown={handleBackdropClick}>
      <section aria-labelledby="match-dialog-title" aria-modal="true" className="modal-card scorecard-modal" role="dialog">
        <div className="modal-header">
          <div><span className="eyebrow">{match.tournament}</span><h2 id="match-dialog-title">{editMode ? 'Update match' : 'Match centre'}</h2></div>
          <button aria-label="Close" className="icon-button" onClick={onClose} type="button"><X size={19} /></button>
        </div>
        {editMode ? (
          <form className="modal-form" onSubmit={onSave}>
            <div className="form-score-pair"><label>{match.homeTeam} score<input defaultValue={match.homeScore || ''} name="homeScore" placeholder="e.g. 186/4" required /></label><label>{match.awayTeam} score<input defaultValue={match.awayScore || ''} name="awayScore" placeholder="e.g. 184/8" required /></label></div>
            <div className="form-score-pair"><label>Overs<input defaultValue={match.overs || ''} name="overs" placeholder="e.g. 18.2" /></label><label>Match status<select defaultValue={match.status} name="status"><option>Upcoming</option><option>Live</option><option>Completed</option></select></label></div>
            <div className="modal-actions"><button className="button button-outline" onClick={onClose} type="button">Cancel</button><button className="button button-primary" type="submit">Save update</button></div>
          </form>
        ) : (
          <>
            <div className="scorecard-match-meta"><span className={`match-status status-${match.status.toLowerCase()}`}>{match.status === 'Live' && <span className="live-dot" />}{match.status}</span><span>{match.format}</span><span><MapPin size={13} /> {match.venue}</span></div>
            <div className="scorecard-teams">
              <div><div className="team-monogram scorecard-monogram">{getInitials(match.homeTeam)}</div><strong>{match.homeTeam}</strong><span>{match.homeScore || 'Yet to bat'}</span><small>{match.overs ? `${match.overs} overs` : ''}</small></div>
              <span className="scorecard-vs">VS</span>
              <div><div className="team-monogram scorecard-monogram">{getInitials(match.awayTeam)}</div><strong>{match.awayTeam}</strong><span>{match.awayScore || 'Yet to bat'}</span><small>{match.awayOvers ? `${match.awayOvers} overs` : ''}</small></div>
            </div>
            {match.scorecard?.length > 0 && (
              <div className="innings-list">
                {match.scorecard.map((innings, index) => (
                  <section className="scorecard-innings" key={`${innings.team}-${index}`}>
                    <div className="innings-heading">
                      <strong>{index + 1}{index === 0 ? 'st' : 'nd'} innings · {innings.team}</strong>
                      <span>{innings.total} <i>({innings.overs} overs)</i></span>
                    </div>
                    <div className="scorecard-table-wrap">
                      <table className="scorecard-table batting-table">
                        <thead><tr><th>Batter</th><th>Dismissal</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>
                        <tbody>{innings.batting.map((batter) => (
                          <tr key={batter.name}>
                            <th scope="row">{batter.name}</th>
                            <td>{batter.dismissal}</td>
                            <td>{batter.runs}</td>
                            <td>{batter.balls}</td>
                            <td>{batter.fours}</td>
                            <td>{batter.sixes}</td>
                            <td>{batter.balls ? ((batter.runs / batter.balls) * 100).toFixed(1) : '—'}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                    <div className="scorecard-table-wrap bowling-wrap">
                      <table className="scorecard-table bowling-table">
                        <thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>ECON</th></tr></thead>
                        <tbody>{innings.bowling.map((bowler) => (
                          <tr key={bowler.name}>
                            <th scope="row">{bowler.name}</th>
                            <td>{bowler.overs}</td>
                            <td>{bowler.maidens}</td>
                            <td>{bowler.runs}</td>
                            <td>{bowler.wickets}</td>
                            <td>{oversToNumber(bowler.overs) ? (bowler.runs / oversToNumber(bowler.overs)).toFixed(1) : '—'}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  </section>
                ))}
              </div>
            )}
            <div className="scorecard-detail">
              <div><span><CalendarDays size={14} /> {formatDate(match.date)} · {match.time}</span><span><Clock3 size={14} /> {match.result || match.matchNote || 'Match information'}</span></div>
              <p>{match.status === 'Live' ? 'Live match data is updated by the match admin.' : match.status === 'Completed' ? 'This fixture has concluded. View the final scores above.' : 'Match details and scorecard will be available when play begins.'}</p>
            </div>
            <div className="modal-actions"><button className="button button-outline" onClick={onClose} type="button">Close</button><button className="button button-primary" onClick={onEdit} type="button">Update score <ArrowRight size={15} /></button></div>
          </>
        )}
      </section>
    </div>
  )
}

function MatchFormDialog({ onClose, onSave }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section aria-labelledby="match-form-title" aria-modal="true" className="modal-card" role="dialog">
        <div className="modal-header">
          <div><span className="eyebrow">FIXTURE MANAGEMENT</span><h2 id="match-form-title">Add a match</h2></div>
          <button aria-label="Close" className="icon-button" onClick={onClose} type="button"><X size={19} /></button>
        </div>
        <form className="modal-form" onSubmit={onSave}>
          <div className="form-score-pair"><label>Home team<input autoFocus name="homeTeam" placeholder="e.g. India" required /></label><label>Away team<input name="awayTeam" placeholder="e.g. Australia" required /></label></div>
          <label>Tournament<input name="tournament" placeholder="e.g. ICC Champions Trophy" /></label>
          <div className="form-score-pair"><label>Match date<input name="date" required type="date" /></label><label>Start time<input name="time" type="time" /></label></div>
          <div className="form-score-pair"><label>Venue<input name="venue" placeholder="City, stadium" required /></label><label>Format<select defaultValue="ODI" name="format"><option>T20</option><option>ODI</option><option>Test</option><option>T20I</option></select></label></div>
          <div className="modal-actions"><button className="button button-outline" onClick={onClose} type="button">Cancel</button><button className="button button-primary" type="submit"><Plus size={16} /> Add match</button></div>
        </form>
      </section>
    </div>
  )
}

export default App
