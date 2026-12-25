import React, { useState } from 'react'
import { useGlobalStore } from 'state'
import { usePageType } from 'contexts/page'
import { useBackToClose } from 'hooks/useBackToClose'
import { useIsMobile } from 'hooks/mobile'
import { Listing } from 'data_processing/listing'
import { Icon } from 'components/ui/Icon'
import { Menu } from 'components/ui/Menu'
import { Sheet } from 'components/ui/Dialog'
import { showToast } from 'components/ui/Toast'
import { TextField } from './fields'
import { Category, FilterGroup, useFilterGroups } from './groups'

const useActions = (groups: FilterGroup[]) => {
  const { clearFilters, saveDefaults } = useGlobalStore()
  const page_type = usePageType()
  return {
    clear: () => {
      // on these, Reddit has sorted and chosen, so it has to be asked again
      const needsLoading = groups.some(
        ({ key, isSet }) => isSet && ['sort', 'kind'].includes(key)
      )
      if (page_type === 'user' && needsLoading) {
        window.location.href =
          window.location.pathname.split('/').slice(0, 3).join('/') + '/'
      } else {
        clearFilters(page_type)
      }
    },
    save: () => {
      saveDefaults(page_type)
      showToast('Saved. These filters will be on next time')
    },
  }
}

const GroupMenu = ({ group }: { group: FilterGroup }) => (
  <Menu
    buttonClass={`menu-button ${group.isSet ? 'set' : ''}`}
    aria-label={`${group.title}: ${group.value}`}
    label={
      <>
        <Icon name={group.icon} className="sign" />
        <span className="words">{group.buttonText || group.value}</span>
        <Icon name="down" small />
      </>
    }
  >
    {close => group.content('pick', () => close({ refocus: true }))}
  </Menu>
)

const MORE_TITLES = { tags: 'Who wrote it, and where' }

// Those with a title of their own inside
const titled = ['numbers', 'flair']

const MoreMenu = ({ groups, clear, save }) => {
  const [first, ...others] = groups
  const show = group => (
    <React.Fragment key={group.key}>
      {!titled.includes(group.key) && (
        <p className="group-title">{MORE_TITLES[group.key] || group.title}</p>
      )}
      {group.content('radio', () => {})}
    </React.Fragment>
  )
  return (
    <Menu
      buttonClass={`menu-button ${groups.some(group => group.isSet) ? 'set' : ''}`}
      boxClass="more"
      label={
        <>
          <Icon name="filter" className="sign" />
          <span className="words">More</span>
          <Icon name="down" small />
        </>
      }
    >
      <div className={others.length ? 'columns' : ''}>
        <div>{show(first)}</div>
        {others.length > 0 && <div>{others.map(show)}</div>}
      </div>
      <div className="foot">
        <button type="button" className="btn small" onClick={clear}>
          Clear all
        </button>
        <button type="button" className="btn small" onClick={save}>
          Use as my default
        </button>
      </div>
    </Menu>
  )
}

const FilterRow = ({ groups }: { groups: FilterGroup[] }) => {
  const actions = useActions(groups)
  const inMore = groups.filter(group => group.inMore)
  return (
    <div className="tools" role="group" aria-label="Filters">
      {groups
        .filter(group => !group.inMore)
        .map(group => (
          <GroupMenu key={group.key} group={group} />
        ))}
      {inMore.length > 0 && <MoreMenu groups={inMore} {...actions} />}
    </div>
  )
}

const FilterSheet = ({ groups, numShown }) => {
  const { keywords } = useGlobalStore().state
  const { clear, save } = useActions(groups)
  const [isOpen, setIsOpen] = useState(false)
  const [openGroup, setOpenGroup] = useState('')
  const close = () => setIsOpen(false)
  useBackToClose(isOpen, close)
  const numSet = groups.filter(group => group.isSet).length + (keywords ? 1 : 0)
  return (
    <>
      <button
        type="button"
        className="filter-fab"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <Icon name="filter" />
        Filters
        {numSet > 0 && <span className="count">{numSet}</span>}
      </button>
      {isOpen && (
        <Sheet
          title="Filters"
          close={close}
          headButton={
            <button type="button" className="btn small text" onClick={clear}>
              Clear
            </button>
          }
          done={`Show ${numShown.toLocaleString()} item${numShown === 1 ? '' : 's'}`}
        >
          <TextField
            name="keywords"
            label="Words in the title or text"
            icon="search"
          />
          {groups.map(group => (
            <div className="accordion" key={group.key}>
              <button
                type="button"
                aria-expanded={openGroup === group.key}
                onClick={() =>
                  setOpenGroup(openGroup === group.key ? '' : group.key)
                }
              >
                <Icon name={group.icon} className="sign" />
                {group.title}
                <span className={`value ${group.isSet ? 'set' : ''}`}>
                  {group.value}
                </span>
                <Icon name="down" small />
              </button>
              {openGroup === group.key && (
                <div className="inside">{group.content('radio', () => {})}</div>
              )}
            </div>
          ))}
          <div className="accordion plain">
            <button type="button" onClick={save}>
              Use these as my default
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}

export const Filters = ({
  subreddit = '',
  listing,
  ...category
}: Category & { subreddit?: string; listing: Listing }) => {
  const isMobile = useIsMobile()
  const groups = useFilterGroups({ subreddit, listing, ...category })
  return isMobile ? (
    <FilterSheet groups={groups} numShown={listing.shownItems.length} />
  ) : (
    <FilterRow groups={groups} />
  )
}

// Beside the headline. On a phone it is the first thing in the sheet.
export const FindWords = () => (
  <TextField
    name="keywords"
    label="Find words"
    icon="search"
    className="find-words"
  />
)

export default Filters
